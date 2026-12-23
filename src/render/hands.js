import * as T from '../../vendor/three/three.js'
import { swing } from '../combat/rules.js'

// Extract forearms from the bind pose, keeping the exact glove UVs and fingers.
// A separate lens keeps the arms away from walls and independent of world FOV.
export function forearm(mesh, side) {
  const src = mesh.geometry,
    a = src.attributes
  const vertices = [],
    uv = [],
    normal = []
  const allowed = new Set(
    ['Hand', 'Forearm'].map((n) =>
      mesh.skeleton.bones.findIndex((b) => b.name === n + side),
    ),
  )
  const use = (i) =>
    allowed.has(a.skinIndex.getX(i)) ||
    (a.skinWeight.getY(i) > 0.34 && allowed.has(a.skinIndex.getY(i)))
  const v = new T.Vector3()
  for (let i = 0; i < src.index.count; i += 3) {
    const face = [0, 1, 2].map((k) => src.index.getX(i + k))
    if (!face.every(use)) continue
    for (const j of face) {
      vertices.push(...v.fromBufferAttribute(a.position, j).toArray())
      normal.push(...v.fromBufferAttribute(a.normal, j).toArray())
      uv.push(a.uv.getX(j), a.uv.getY(j))
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key, data, n] of [
    ['position', vertices, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, n))
  const grip = side === 'R' ? 'Sword' : 'HandL'
  const bind = mesh.skeleton.boneInverses[
    mesh.skeleton.bones.findIndex((b) => b.name === grip)
  ]
    .clone()
    .invert()
  v.setFromMatrixPosition(bind)
  if (side === 'L') v.y -= 0.08
  return geo.translate(-v.x, -v.y, -v.z)
}
export function hands(hero) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.02, 6)
  const source = hero.body.getObjectByName('SurvivorV1')
  const limbs = ['L', 'R'].map((side) => {
    const m = source
      ? new T.Mesh(forearm(source, side), source.material)
      : new T.Mesh(
          new T.CapsuleGeometry(0.046, 0.25),
          new T.MeshStandardMaterial({ color: 0x49382f }),
        )
    scene.add(m)
    return m
  })
  const sword = new T.Group()
  for (const part of hero.sword.children) sword.add(part.clone())
  sword.scale.setScalar(0.72)
  scene.add(sword, new T.HemisphereLight(0xffefdf, 0x8ba3ae, 2.2))
  const key = new T.DirectionalLight(0xffd196, 2.5)
  key.position.set(-3, 4, 1)
  scene.add(key)
  const [left, right] = limbs
  function update(aspect, time, attack, combo, heavy, dodge, pulse) {
    if (aspect !== camera.aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const width = Math.min(1, aspect / 1.12)
    const { p, q } = swing(attack, heavy)
    const cut =
      hero.cut?.weight ??
      (attack > 0
        ? T.MathUtils.smoothstep(p, 0, 0.2) *
          (1 - T.MathUtils.smoothstep(p, 0.68, 1))
        : 0)
    const across =
      (heavy
        ? Math.cos(q * 2 * Math.PI)
        : (hero.cut?.side ?? combo * (q * 2 - 1))) * cut
    const stride = Math.min(1, hero.gait / 4)
    const breath =
      0.004 * Math.sin(time * 2.6) + 0.012 * stride * Math.sin(hero.phase * 2)
    const drop = 0.095 * Math.sin((dodge / 0.32) * Math.PI)
    const cast = Math.sin(Math.PI * pulse)
    const sway = 0.025 * stride * Math.sin(hero.phase)
    left.position.set(
      (-0.229 + 0.092 * cast) * width,
      -0.206 + breath - drop + 0.13 * cast - 0.05 * cut,
      -0.459 - sway - 0.15 * cast,
    )
    left.rotation.set(1.03 + 0.32 * cast, 0.22, 0.33, 'YXZ')
    right.position.set(
      (0.228 * (1 - cut) + 0.192 * across) * width,
      -0.194 + breath - drop + 0.089 * cut + 0.082 * across - 0.04 * cast,
      -0.486 + sway - 0.14 * cut,
    )
    right.rotation.set(1.12 + 0.18 * cut, -0.12, -0.48 + 0.37 * across, 'YXZ')
    sword.position.copy(right.position)
    sword.rotation.set(
      -0.89 - 0.49 * cut + 0.21 * across,
      -0.045 - 0.77 * across,
      -0.17 - 0.31 * across,
      'YXZ',
    )
  }
  return { scene, camera, update }
}
