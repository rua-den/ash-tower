import { sample, activePose } from '../actors/weapon-motion.js'
import { rack, articulate, supportPoint } from '../actors/gear.js'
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
      // Keep glove UVs on the leather swatch. Interpolating from glove
      // to skin across the white reference background caused bright seams.
      const x = a.uv.getX(j) * 1672,
        y = a.uv.getY(j) * 941
      if (x >= 144 && x <= 169 && y > 404 && y <= 468) {
        uv.push((151 + (x - 144) * 0.26) / 1672, (406 + (y - 404) * 0.69) / 941)
      } else uv.push(a.uv.getX(j), a.uv.getY(j))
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
export function hands(hero, gpu = false) {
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
  const select = rack(sword, gpu)
  // The curled fingers run along bind -Z. Rotate that axis onto the
  // handle (+Y), then roll about the shaft to point the elbow outwards.
  const handBind = new T.Quaternion().setFromEuler(
    new T.Euler(Math.PI / 2, 1.19, 0, 'YXZ'),
  )
  const stance = {}
  const support = new T.Vector3()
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
    // Fit the hand silhouettes inside the lower corners even in portrait.
    const width = Math.min(1.45, aspect / 0.97)
    const size = Math.min(1, 0.54 + 0.5 * aspect)
    left.scale.setScalar(size)
    right.scale.setScalar(size)
    sword.scale.setScalar(0.72 * size)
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
    const cast = Math.max(Math.sin(Math.PI * pulse), hero.shot || 0)
    const air = (hero.tuck || 0) * 0.042 - (hero.land || 0) * 0.031
    const swingArm = Math.sin(hero.phase - 0.38) * stride * (1 - cut)
    const sway = 0.025 * stride * Math.sin(hero.phase)
    left.position.set(
      (-0.206 + 0.091 * cast + 0.016 * swingArm) * width,
      -0.19 +
        breath +
        air -
        drop +
        0.108 * cast -
        0.056 * cut +
        0.028 * swingArm,
      -0.48 - sway - 0.103 * cast - 0.035 * swingArm,
    )
    left.rotation.set(1.92 + 0.16 * swingArm + 0.18 * cast, -0.22, 0.3, 'YXZ')
    sample(stance, 'sword', hero.breath ?? (time / 3.3) % 1)
    const ease = (1 - cut) * (1 - stride)
    right.position.set(
      (0.148 * (1 - cut) +
        stance.x * ease +
        0.136 * across +
        0.022 * cut -
        0.011 * swingArm) *
        width,
      -0.187 +
        stance.y * ease +
        breath +
        air -
        drop +
        0.045 * cut +
        0.062 * across -
        0.029 * cast -
        0.019 * swingArm,
      -0.54 + stance.z * ease + sway - 0.14 * cut,
    )
    sword.position.copy(right.position)
    sword.rotation.set(
      -0.55 +
        stance.lean * ease -
        0.45 * cut +
        0.19 * across -
        0.084 * swingArm,
      -0.026 - 0.68 * across + 0.055 * swingArm,
      0.135 + stance.turn * ease - 0.26 * across,
      'YXZ',
    )
    const id = hero.weapon || 'sword'
    select(id)
    if (id === 'sword') {
      right.quaternion.copy(sword.quaternion).multiply(handBind)
      // Keep the guard and glove at the same model scale.
      sword.scale.setScalar(size)
    } else {
      const pose = activePose(hero)
      const { draw, tilt, chant, release } = pose
      articulate(sword, id, pose, hero.stock || { arrows: 1 })
      const kick = hero.kick || 0
      const bow = id === 'bow',
        book = id === 'book'
      right.position.set(
        ((book ? 0.096 : bow ? 0.091 : 0.127) + pose.x - 0.009 * swingArm) *
          width,
        (book ? -0.231 : -0.173) + air + breath + kick * 0.014 + pose.y - drop,
        (book ? -0.585 : bow ? -0.656 : -0.426) +
          kick * 0.04 +
          pose.z +
          sway * 0.46,
      )
      sword.position.copy(right.position)
      sword.scale.setScalar(size * (book ? 0.72 : bow ? 0.82 : 0.77))
      sword.rotation.set(
        (book ? 0.39 : 0.02) +
          kick * 0.08 +
          0.2 * tilt -
          0.14 * chant +
          pose.lean * 0.24,
        (book ? 0.02 : bow ? -0.32 : 0.115) * width +
          0.38 * tilt +
          pose.turn * 0.13,
        bow ? -0.21 + 0.15 * draw : -0.58 * tilt + pose.bank,
        'YXZ',
      )
      if (book) {
        // Keep the flash below the aiming ray, including portrait lenses.
        const rune = sword.getObjectByName('rune')
        rune.scale.setScalar(0.6 + 0.18 * chant - 0.27 * release)
        rune.position.set(0, 0.04 * chant, -0.17 * release)
      }
      supportPoint(support, id, pose)
      left.position
        .copy(
          support
            .multiplyScalar(sword.scale.x)
            .applyQuaternion(sword.quaternion),
        )
        .add(sword.position)
      if (book) {
        // The casting hand is free. Sweep left of the reticle as it rises.
        left.position.x -= 0.13 * chant * size
        left.position.y -= 0.045 * chant
      }
      left.rotation.set(
        1.93 + 0.27 * chant - 0.29 * release - 0.31 * pose.drop,
        -0.58 - 0.28 * draw + 0.37 * tilt,
        0.38 + 0.4 * chant - 0.45 * pose.reach,
        'YXZ',
      )
      if (book) right.rotation.set(1.89, 0.26, -0.44, 'YXZ')
      else right.quaternion.copy(sword.quaternion).multiply(handBind)
    }
  }
  return { scene, camera, update }
}
