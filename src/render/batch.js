import * as T from '../../vendor/three/three.js'
// Preserve moving subtrees. Static repeated details use one draw per geometry and material.
export function batchStatic(parent, excluded = []) {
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
      const key = node.material.uuid + node.geometry.uuid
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
    list.forEach((node, i) => {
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
