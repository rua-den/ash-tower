import { survivor } from './survivor.js'
import { wardrobe, equipment } from './wardrobe.js'
import * as T from '../../vendor/three/three.js'
import { add, g, mesh, tex } from '../core/geometry.js'
let shadow = new T.MeshBasicMaterial({
  map: tex(128, (q) => {
    let t = q.createRadialGradient(64, 64, 0, 64, 64, 64)
    t.addColorStop(0, '#000d')
    t.addColorStop(1, '#0000')
    q.fillStyle = t
    q.fillRect(0, 0, 128, 128)
  }),
  transparent: true,
  depthWrite: false,
})
export function actor(S, z, x, l, gltf) {
  const bones = []
  function bone(parent, name, x = 0, y = 0, z = 0) {
    const joint = add(parent, new T.Bone(), x, y, z)
    joint.name = name
    bones.push(joint)
    return joint
  }
  let root = g(S, x, 0, l)
  let sh = mesh(
    root,
    new T.PlaneGeometry(),
    shadow,
    -0.2,
    0.012,
    0.35,
    1.22,
    2.25,
    1,
  )
  sh.rotation.order = 'YXZ'
  sh.rotation.set(-Math.PI / 2, -0.46, 0)

  if (gltf) {
    const a = {
      ...survivor(gltf),
      root,
      z,
      gait: 0,
      hp: 100,
      p: root.position,
      stun: 0,
      cd: 0,
      phase: 0,
    }
    root.add(a.body)
    equipment(a)
    return a
  }
  const body = bone(root, 'Hips', 0, 0.93),
    ch = bone(body, 'Spine'),
    neck = bone(ch, 'Neck', 0, 0.58),
    head = bone(neck, 'Head', 0, 0.12)
  const legs = [],
    arms = []
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'R' : 'L',
      thigh = bone(body, 'Thigh.' + side, 0.114 * s),
      knee = bone(thigh, 'Shin.' + side, 0, -0.425),
      foot = bone(knee, 'Foot.' + side, 0, -0.421)
    const arm = bone(ch, 'UpperArm.' + side, 0.254 * s, 0.444),
      el = bone(arm, 'Forearm.' + side, 0, -0.319),
      hand = bone(el, 'Hand.' + side, 0, -0.31)
    legs.push({ thigh, knee, foot })
    arms.push({ arm, el, hand })
  }
  const sword = z ? null : bone(arms[1].hand, 'Sword')
  const a = { root, body, ch, neck, head, legs, arms, sword, z }
  wardrobe(a)
  root.updateMatrixWorld(true)
  const rig = new T.Skeleton(bones)
  const previous = bones.map((b) => b.quaternion.clone())
  return {
    rig,
    previous,
    gait: 0,
    ...a,
    sword,
    z,
    hp: z ? 3 : 100,
    p: root.position,
    stun: 0,
    wind: 0,
    cd: 0,
    phase: z * 2,
    death: 0,
  }
}
