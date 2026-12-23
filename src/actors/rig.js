import * as T from '../../vendor/three/three.js'
import { sin, cos, PI, r } from '../core/math.js'
import {
  add,
  g,
  mesh,
  B,
  E,
  Y,
  tip,
  gold,
  red,
  iron,
  black,
  brass,
  tex,
} from '../core/geometry.js'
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
export function actor(S, z, x, l) {
  const bones = []
  function bone(parent, name, x = 0, y = 0, z = 0) {
    const joint = add(parent, new T.Bone(), x, y, z)
    joint.name = name
    bones.push(joint)
    return joint
  }
  let root = g(S, x, 0, l),
    body = bone(root, 'Hips', 0, 0.93),
    ch = bone(body, 'Spine'),
    neck = bone(ch, 'Neck', 0, 0.58),
    head = bone(neck, 'Head', 0, 0.12),
    skin = z ? 0x819380 : 0xbf8160,
    coat = z ? [0x684036, 0x506358, 0x545058][z % 3] : 0x243141,
    pants = z ? 0x302d30 : 0x19242c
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
  sh.rotation.set(-PI / 2, -0.46, 0)
  E(ch, coat, 0, 0.31, 0, 0.285, 0.39, 0.175)
  B(ch, coat, 0, 0.12, 0, 0.414, 0.26, 0.29)
  Y(ch, black, 0, 0.025, 0, 0.49, 0.092, 0.35)
  Y(ch, skin, 0, 0.59, 0, 0.17, 0.19, 0.15)
  E(head, skin, 0, 0.05, 0, 0.15, 0.19, 0.148)
  B(head, skin, 0, -0.028, -0.043, 0.199, 0.151, 0.18)
  let arms = [],
    legs = [],
    sword
  for (let s of [-1, 1]) {
    B(head, black, s * 0.063, 0.038, -0.133, 0.102, 0.045, 0.044).rotation.z =
      -s * 0.27
    B(head, z ? red : black, s * 0.066, 0.032, -0.16, 0.055, 0.019, 0.008)
    let side = s > 0 ? 'R' : 'L',
      thigh = bone(body, 'Thigh.' + side, 0.126 * s),
      knee = bone(thigh, 'Shin.' + side, 0, -0.425),
      foot = bone(knee, 'Foot.' + side, 0, -0.421)
    Y(thigh, pants, 0, -0.215, 0, 0.202, 0.435, 0.219)
    E(thigh, pants, 0, -0.19, 0, 0.123, 0.257, 0.127)
    B(thigh, coat, s * 0.094, -0.24, 0, 0.05, 0.166, 0.18)
    E(knee, pants, 0, -0.14, 0, 0.096, 0.245, 0.103)
    Y(knee, black, 0, -0.305, 0, 0.17, 0.195, 0.18)
    E(foot, black, 0, 0, -0.041, 0.097, 0.085, 0.162)
    B(foot, 0x403831, 0, -0.057, -0.041, 0.177, 0.043, 0.29)
    B(knee, iron, 0, 0, -0.077, 0.148, 0.164, 0.086)
    legs.push({ thigh, knee, foot })
    let arm = bone(ch, 'UpperArm.' + side, 0.282 * s, 0.47),
      el = bone(arm, 'Forearm.' + side, 0, -0.319),
      hand = bone(el, 'Hand.' + side, 0, -0.31)
    arms.push({ arm, el, hand })
    E(arm, coat, 0, -0.1, 0, 0.117, 0.21, 0.129)
    Y(arm, coat, 0, -0.205, 0, 0.19, 0.234, 0.199)
    Y(arm, z ? 0x473336 : black, 0, -0.262, 0, 0.205, 0.072, 0.214)
    E(el, skin, 0, -0.132, 0, 0.079, 0.191, 0.083)
    Y(el, z ? skin : black, 0, -0.241, 0, 0.14, 0.114, 0.15)
    E(hand, z ? skin : black, 0, -0.016, 0, 0.076, 0.103, 0.081)
    if (!z && s === 1) {
      sword = bone(hand, 'Sword')
      Y(sword, black, 0, 0, 0, 0.055, 0.38, 0.055)
      B(sword, brass, 0, 0.16, 0, 0.29, 0.047, 0.08)
      B(sword, 0xc0d0d6, 0, 0.71, 0, 0.091, 1.06, 0.042)
      B(sword, gold, 0.049, 0.73, 0, 0.012, 1.08, 0.044)
      B(sword, iron, -0.024, 0.71, 0, 0.028, 1.08, 0.046)
      mesh(sword, tip, 0xd6dce0, 0, 1.31, 0, 0.105, 0.15, 0.045)
    }
  }
  let tails = []
  if (z) {
    B(head, 0x362123, 0, -0.057, -0.14, 0.136, 0.069, 0.035)
    for (let i = 0; i < 7; i++)
      E(
        ch,
        0x552524,
        r() * 0.33 - 0.16,
        r() * 0.43 + 0.1,
        -0.148,
        0.043,
        0.079,
        0.032,
      )
    for (let i = 0; i < 5; i++)
      mesh(
        ch,
        tip,
        i % 2 ? red : 0x762d22,
        0.17 - i * 0.08,
        0.55 + i * 0.033,
        0.121,
        0.103,
        0.29,
        0.097,
      ).rotation.x = 0.8
  } else {
    E(head, black, 0, 0.125, 0.022, 0.186, 0.176, 0.184)
    for (let j = 0; j < 36; j++) {
      let a = j * 2.4,
        o = mesh(
          head,
          tip,
          j % 3 ? black : 0x242326,
          0.138 * sin(a),
          0.122 + r() * 0.135,
          0.143 * cos(a),
          0.109,
          0.224,
          0.118,
        )
      o.rotation.x = cos(a) * 0.92 + 0.36
      o.rotation.z = -sin(a) * 0.96 - 0.35
    }
    for (let i = 0; i < 3; i++)
      Y(
        ch,
        i === 1 ? 0xe95110 : 0xb22e08,
        0,
        0.527 + i * 0.047,
        0,
        0.478 - i * 0.034,
        0.091,
        0.406,
      ).rotation.z = (i - 1) * 0.13
    for (let j = 0; j < 2; j++) {
      let tail = g(ch, 0.09, 0.58, 0.17)
      for (let i = 0; i < 11; i++) {
        let joint = g(tail, i ? 0.093 : 0, 0, 0)
        B(
          joint,
          j ? 0xd73906 : 0xff6012,
          0.047,
          0,
          0,
          0.112,
          (j ? 0.071 : 0.117) * (1 - i * 0.044),
          0.033,
        )
        tails.push(joint)
        tail = joint
      }
    }
    for (let s of [-1, 1])
      B(ch, 0x503929, s * 0.166, 0.34, 0.101, 0.061, 0.45, 0.203).rotation.z =
        -s * 0.16
    let bag = g(ch, -0.028, 0.266, 0.213)
    bag.rotation.z = 0.09
    B(bag, 0x422f23, 0, 0, 0, 0.4, 0.419, 0.191)
    B(bag, 0x775439, 0, 0.091, 0.08, 0.431, 0.188, 0.094)
    B(bag, 0x65452e, 0, -0.109, 0.106, 0.339, 0.135, 0.084)
    for (let s of [-1, 1]) {
      B(bag, 0x2e2119, 0.126 * s, 0.049, 0.138, 0.037, 0.28, 0.032)
      B(bag, brass, 0.126 * s, 0.014, 0.155, 0.052, 0.045, 0.018)
    }
    B(bag, 0xd3b989, 0, 0.119, 0.136, 0.126, 0.049, 0.014)
  }
  root.updateMatrixWorld(true)
  const rig = new T.Skeleton(bones)
  const previous = bones.map((b) => b.quaternion.clone())
  return {
    rig,
    previous,
    gait: 0,
    root,
    body,
    ch,
    neck,
    head,
    legs,
    arms,
    tails,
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
