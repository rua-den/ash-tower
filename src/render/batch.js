import * as T from '../../vendor/three/three.js'
// Preserve moving subtrees. Static repeated details use one draw per geometry and material.
export function batchStatic(parent, excluded = [], palette = false) {
  const skip = new Set(excluded),
    groups = new Map()
  function visit(node) {
    if (skip.has(node) || node.name === 'tank' || node.isBone) return
    if (
      node.isMesh &&
      !node.material.transparent &&
      !node.material.isShaderMaterial &&
      !node.children.length
    ) {
      const m = node.material
      const tint =
        palette &&
        !m.map &&
        !m.vertexColors &&
        (m.isMeshBasicMaterial ||
          (m.isMeshStandardMaterial && m.flatShading && !m.emissive.getHex()))
      const key =
        (tint
          ? m.type + ':' + m.side + ':' + m.roughness + ':' + m.metalness
          : m.uuid) + node.geometry.uuid
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(node)
    }
    for (const child of node.children) visit(child)
  }
  parent.updateWorldMatrix(true, true)
  visit(parent)
  const inverse = parent.matrixWorld.clone().invert()
  for (const list of groups.values()) {
    if (list.length < 3) continue
    const batch = new T.InstancedMesh(
      list[0].geometry,
      list[0].material,
      list.length,
    )
    const colored = palette && list.some((n) => n.material !== batch.material)
    if (colored) {
      batch.material = batch.material.clone()
      batch.material.color.setHex(0xffffff)
    }
    list.forEach((node, i) => {
      if (colored) batch.setColorAt(i, node.material.color)
      batch.setMatrixAt(
        i,
        new T.Matrix4().multiplyMatrices(inverse, node.matrixWorld),
      )
      node.removeFromParent()
    })
    parent.add(batch)
  }
}
// Join static meshes in joint-local coordinates. The joint still drives each group.
// Never include animated objects such as scarf strips, a swinging bag or a child bone.
export function batchRig(bones, exclude) {
  for (const bone of bones) {
    const groups = new Map()
    for (const o of bone.children) {
      if (
        !o.isMesh ||
        exclude.includes(o) ||
        o.children.length ||
        o.material.transparent
      )
        continue
      if (!groups.has(o.material)) groups.set(o.material, [])
      groups.get(o.material).push(o)
    }
    for (const [material, objects] of groups) {
      if (objects.length < 2) continue
      const attributes = { position: [], normal: [], uv: [] },
        indices = []
      for (const o of objects) {
        o.updateMatrix()
        const geom = o.geometry.clone().applyMatrix4(o.matrix)
        const start = attributes.position.length / 3
        for (const key of Object.keys(attributes))
          attributes[key].push(...geom.attributes[key].array)
        if (geom.index) {
          for (const n of geom.index.array) indices.push(start + n)
        } else
          for (let i = 0; i < geom.attributes.position.count; i++)
            indices.push(start + i)
        geom.dispose()
        bone.remove(o)
      }
      const geometry = new T.BufferGeometry()
      for (const [name, array] of Object.entries(attributes))
        geometry.setAttribute(
          name,
          new T.Float32BufferAttribute(array, name === 'uv' ? 2 : 3),
        )
      geometry.setIndex(indices)
      bone.add(new T.Mesh(geometry, material))
    }
  }
}

// Rigid parts become a single-weight skin per compatible material. Keep
// emissive details, atlas panels and animated accessories independent.
// Reduce tessellation only on untextured round accessories on touch devices.
// The source geometry is shared by other actors and must remain unchanged.
let smallRound, smallTube
function skinSource(o, compact) {
  const geo = o.geometry
  if (!compact || o.material.map) return geo
  const p = geo.parameters
  if (
    geo.type === 'IcosahedronGeometry' &&
    p.radius === 1 &&
    p.detail === 1 &&
    Math.max(o.scale.x, o.scale.y, o.scale.z) < 0.22
  )
    return (smallRound ??= new T.IcosahedronGeometry(1, 0))
  if (
    geo.type === 'CylinderGeometry' &&
    p.radiusTop === 0.5 &&
    p.radiusBottom === 0.5 &&
    p.height === 1 &&
    p.radialSegments === 14
  )
    return (smallTube ??= new T.CylinderGeometry(0.5, 0.5, 1, 6))
  return geo
}
export function skinMob(a, compact = false) {
  // The warning travels as one object. Its ten stripes never move independently.
  if (compact && a.rush) batchStatic(a.warning)
  const groups = new Map()
  a.root.updateMatrixWorld(true)
  a.rig.calculateInverses()
  const toRoot = a.root.matrixWorld.clone().invert()
  a.rig.bones.forEach((bone, index) => {
    for (const o of bone.children) {
      if (
        !o.isMesh ||
        o.children.length ||
        a.streamers?.includes(o) ||
        o === a.bag ||
        o.material.transparent
      )
        continue
      const m = o.material
      const key =
        m.isMeshStandardMaterial && !m.map && m.flatShading ? 'solid' : m
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push({ o, index })
    }
  })
  for (const [key, parts] of groups) {
    if (parts.length < 2) continue
    const geom = new T.BufferGeometry()
    const data = {
        position: [],
        normal: [],
        uv: [],
        skinWeight: [],
        skinIndex: [],
        color: [],
      },
      indices = []
    for (const { o, index } of parts) {
      const g = skinSource(o, compact)
        .clone()
        .applyMatrix4(new T.Matrix4().multiplyMatrices(toRoot, o.matrixWorld))
      const start = data.position.length / 3
      for (const attr of ['position', 'normal', 'uv'])
        data[attr].push(...g.attributes[attr].array)
      const c = o.material.color
      for (let i = 0; i < g.attributes.position.count; i++) {
        data.skinWeight.push(1, 0, 0, 0)
        data.skinIndex.push(index, 0, 0, 0)
        if (key === 'solid') data.color.push(c.r, c.g, c.b)
      }
      if (g.index) for (const n of g.index.array) indices.push(start + n)
      else
        for (let i = 0; i < g.attributes.position.count; i++)
          indices.push(start + i)
      o.removeFromParent()
      g.dispose()
    }
    for (const [name, values] of Object.entries(data)) {
      if (!values.length) continue
      const Attribute =
        name === 'skinIndex'
          ? T.Uint16BufferAttribute
          : T.Float32BufferAttribute
      geom.setAttribute(
        name,
        new Attribute(
          values,
          name.startsWith('skin') ? 4 : name === 'uv' ? 2 : 3,
        ),
      )
    }
    geom.setIndex(indices)
    const mat =
      key === 'solid'
        ? new T.MeshStandardMaterial({ vertexColors: true, flatShading: true })
        : key
    const mesh = new T.SkinnedMesh(geom, mat)
    mesh.bind(a.rig, a.root.matrixWorld)
    // One conservative local bound covers the raised arms and knockdown.
    // Avoid rebuilding a deformed bounding sphere for every skinned part.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.83, 0), 1.65)
    a.root.add(mesh)
  }
}
