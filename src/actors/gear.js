import { compactGear } from '../render/mobile.js'
import * as T from '../../vendor/three/three.js'
import { B, E, Y, g, lit, black, brass, iron } from '../core/geometry.js'
const amber = lit(0xffc878),
  jade = lit(0x64ffd5),
  oak = 0x854329,
  steel = 0x455864
function rod(parent, color, a, b, r) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const mid = start.clone().lerp(end, 0.5)
  const o = Y(parent, color, ...mid.toArray(), r, start.distanceTo(end), r)
  o.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    end.sub(start).normalize(),
  )
  return o
}
// Models share a local grip origin. Up is +Y, projectiles travel along -Z.
export function gearModel(id) {
  const m = new T.Group()
  m.name = id
  if (id === 'ember') {
    const red = lit(0xff4869)
    B(m, black, 0, 0, 0, 0.07, 0.21, 0.1).rotation.x = 0.24
    B(m, iron, 0, 0.13, -0.1, 0.14, 0.14, 0.48)
    B(m, red, 0, 0.13, -0.43, 0.06, 0.06, 0.46)
    for (const s of [-1,1]) {
      B(m, brass, s*0.075, 0.13, -0.4, 0.035, 0.09, 0.52)
      B(m, red, s*0.098, 0.13, -0.21, 0.02, 0.13, 0.13).rotation.x = 0.785
      B(m, iron, s*0.06, 0.23, -0.49, 0.035, 0.06, 0.3).rotation.x = 0.3
    }
  } else if (id === 'nova') {
    const sun = lit(0xff9857)
    B(m, black, 0, 0, 0, 0.074, 0.22, 0.1).rotation.x = 0.19
    B(m, iron, 0, 0.13, 0.04, 0.18, 0.17, 0.48)
    for (let i=0; i<6; i++)
      Y(m, i%2 ? brass : black, 0, 0.14, -0.23-i*0.07, 0.235, 0.068, 0.235).rotation.x = Math.PI/2
    for (const side of [-1,1]) {
      B(m, sun, side*0.12, 0.14, -0.39, 0.03, 0.055, 0.56)
      B(m, brass, side*0.095, 0.25, -0.1, 0.03, 0.21, 0.09).rotation.z = -side*0.53
    }
    E(m, sun, 0, 0.14, -0.62, 0.093, 0.093, 0.06)
  } else if (id === 'shard') {
    const ice = lit(0x97eaff)
    B(m, black, 0, 0, 0, 0.073, 0.21, 0.095).rotation.x = 0.2
    B(m, 0x1e4866, 0, 0.12, -0.11, 0.13, 0.16, 0.52)
    B(m, ice, 0, 0.13, -0.5, 0.04, 0.04, 0.43)
    for (const s of [-1, 1]) {
      B(m, brass, s*0.074, 0.13, -0.42, 0.035, 0.065, 0.52)
      B(m, ice, s*0.082, 0.13, -0.43, 0.024, 0.038, 0.62)
      B(m, steel, 0, 0.13+s*0.09, -0.29, 0.084, 0.05, 0.31).rotation.x = s*0.4
    }
    B(m, ice, 0, 0.23, -0.05, 0.075, 0.075, 0.075).rotation.z = Math.PI/4
  } else if (id === 'flare') {
    const coal = lit(0xff4d29)
    B(m, black, 0, 0, 0, 0.067, 0.2, 0.075).rotation.x = 0.19
    B(m, 0x772826, 0, 0.11, 0.18, 0.097, 0.123, 0.42)
    B(m, iron, 0, 0.121, -0.15, 0.148, 0.131, 0.32)
    B(m, brass, 0, 0.2, -0.09, 0.095, 0.041, 0.13)
    B(m, coal, 0, 0.224, -0.09, 0.054, 0.012, 0.062)
    for (const s of [-1, 1]) {
      Y(m, black, s * 0.051, 0.126, -0.46, 0.091, 0.48, 0.091).rotation.x =
        Math.PI / 2
      for (let j = 0; j < 4; j++)
        Y(
          m,
          j % 2 ? coal : brass,
          s * 0.051,
          0.126,
          -0.45 - 0.067 * j,
          0.106,
          0.035,
          0.106,
        ).rotation.x = Math.PI / 2
      B(m, coal, s * 0.078, 0.115, -0.09, 0.014, 0.042, 0.12)
    }
  } else if (id === 'lance') {
    const heat = lit(0xff932e)
    B(m, black, 0, 0, 0, 0.061, 0.19, 0.08).rotation.x = 0.22
    B(m, steel, 0, 0.112, -0.12, 0.12, 0.135, 0.56)
    B(m, brass, 0, 0.102, 0.242, 0.082, 0.11, 0.29)
    B(m, black, 0, 0.125, -0.6, 0.088, 0.088, 0.53)
    B(m, heat, 0, 0.186, -0.16, 0.023, 0.012, 0.36)
    for (let i = 0; i < 6; i++)
      Y(
        m,
        i % 2 ? heat : brass,
        0,
        0.125,
        -0.43 - i * 0.058,
        0.154,
        0.039,
        0.154,
      ).rotation.x = Math.PI / 2
    for (const s of [-1, 1]) {
      B(m, black, s * 0.067, 0.122, -0.15, 0.024, 0.069, 0.32)
      B(m, heat, s * 0.08, 0.125, -0.15, 0.009, 0.021, 0.26)
      B(m, brass, s * 0.06, 0.125, -0.847, 0.028, 0.145, 0.17)
    }
  } else if (id === 'arc') {
    const blue = lit(0x66faff)
    B(m, black, 0, 0, 0, 0.058, 0.19, 0.074).rotation.x = 0.21
    B(m, steel, 0, 0.11, -0.08, 0.107, 0.128, 0.46)
    B(m, black, 0, 0.1, 0.23, 0.085, 0.099, 0.28)
    B(m, brass, 0, 0.12, -0.26, 0.135, 0.15, 0.09)
    B(m, blue, 0, 0.12, -0.46, 0.035, 0.04, 0.39)
    for (const s of [-1, 1]) {
      B(m, black, s * 0.05, 0.12, -0.51, 0.036, 0.092, 0.44)
      B(m, blue, s * 0.069, 0.13, -0.5, 0.009, 0.016, 0.4)
      for (let i = 0; i < 4; i++)
        B(
          m,
          blue,
          s * 0.055,
          0.115,
          -0.04 - i * 0.044,
          0.014,
          0.064,
          0.019,
        ).rotation.x = -0.28
    }
  } else if (id === 'book') {
    for (const s of [-1, 1]) {
      const leaf = g(m, s * 0.101, 0.042, 0)
      leaf.name = s > 0 ? 'recto' : 'verso'
      leaf.rotation.z = s * 0.19
      B(leaf, 0x57202a, 0, 0, 0, 0.214, 0.043, 0.307)
      B(leaf, 0xe3c399, 0, 0.026, 0, 0.194, 0.031, 0.278)
      for (const z of [-0.133, 0.133])
        B(leaf, brass, 0, 0.044, z, 0.2, 0.005, 0.01)
      for (let k = 0; k < 7; k++)
        B(
          leaf,
          0x6e4434,
          0,
          0.043,
          0.109 - 0.033 * k,
          0.104 + 0.028 * (k % 3),
          0.003,
          0.006,
        )
      for (const z of [-0.14, 0.14])
        B(leaf, brass, s * 0.093, 0, z, 0.031, 0.05, 0.033)
    }
    B(m, brass, 0, 0.016, 0, 0.024, 0.052, 0.315)
    const rune = g(m)
    rune.name = 'rune'
    E(rune, amber, 0, 0.18, 0, 0.04, 0.066, 0.04)
    for (const a of [0, Math.PI / 2]) {
      const ring = new T.Mesh(new T.TorusGeometry(0.094, 0.004, 4, 20), amber)
      ring.position.y = 0.18
      ring.rotation.set(0.7, a, 0.35)
      rune.add(ring)
    }
  } else if (id === 'bow') {
    Y(m, oak, 0, 0, 0, 0.042, 0.26, 0.042)
    for (const s of [-1, 1]) {
      const path = [
        [0, s * 0.1, 0],
        [0, s * 0.26, -0.066],
        [0, s * 0.46, 0.014],
        [0, s * 0.64, 0.171],
        [0, s * 0.7, 0.13],
      ]
      for (let i = 1; i < path.length; i++)
        rod(m, i === 4 ? brass : iron, path[i - 1], path[i], 0.055 - i * 0.007)
      rod(m, jade, path[4], [0, 0, 0.35], 0.004).name = s > 0 ? 'top' : 'bottom'
      Y(m, brass, 0, s * 0.106, 0, 0.049, 0.028, 0.049)
      E(m, jade, 0, s * 0.26, -0.066, 0.017, 0.037, 0.02)
    }
    const arrow = g(m)
    arrow.name = 'arrow'
    rod(arrow, oak, [0.024, 0, 0.35], [0.024, 0, -0.48], 0.014)
    B(arrow, jade, 0.024, 0, -0.48, 0.035, 0.035, 0.08).rotation.x = 0.24
    for (const s of [-1, 1])
      B(arrow, brass, 0.024, 0.013 * s, 0.293, 0.006, 0.028, 0.077)
  } else if (id === 'ak') {
    B(m, black, 0, 0, 0, 0.052, 0.166, 0.071).rotation.x = -0.22
    B(m, iron, 0, 0.113, -0.076, 0.082, 0.107, 0.352)
    B(m, steel, 0, 0.173, -0.063, 0.066, 0.029, 0.304)
    B(m, oak, 0, 0.102, 0.233, 0.076, 0.104, 0.31).rotation.x = 0.1
    B(m, black, 0, 0.083, 0.38, 0.081, 0.143, 0.033)
    B(m, oak, 0, 0.121, -0.344, 0.085, 0.089, 0.205)
    for (let i = 0; i < 5; i++)
      B(m, black, 0, 0.135, -0.265 - 0.035 * i, 0.089, 0.014, 0.017)
    rod(m, black, [0, 0.132, -0.44], [0, 0.132, -0.712], 0.035)
    rod(m, steel, [0, 0.132, -0.67], [0, 0.132, -0.74], 0.049)
    for (const z of [-0.43, -0.633, 0.02])
      B(m, black, 0, 0.182, z, 0.032, 0.095, 0.027)
    const mag = g(m)
    mag.name = 'mag'
    for (let i = 0; i < 6; i++) {
      const z = -0.162 - i * i * 0.003
      B(mag, iron, 0, 0.048 - 0.033 * i, z, 0.056, 0.047, 0.1).rotation.x =
        0.15 + i * 0.11
      B(mag, steel, 0, 0.048 - 0.033 * i, z, 0.059, 0.011, 0.072).rotation.x =
        0.15 + i * 0.11
    }
    const spent = mag.clone()
    spent.name = 'spent'
    spent.visible = false
    m.add(spent)
    B(m, amber, 0, 0.18, -0.15, 0.068, 0.012, 0.043)
    B(m, brass, 0, 0.031, -0.072, 0.018, 0.017, 0.09)
  }
  return m
}
export function rack(socket, gpu = false) {
  if (gpu) compactGear(socket)
  const original = [...socket.children]
  // Build once on first use. Detached weapons incur no matrix traversal.
  const models = new Map([['sword', original]])
  let selected = 'sword'
  return (id) => {
    if (selected === id) return
    for (const part of models.get(selected)) part.removeFromParent()
    if (!models.has(id)) {
      const model = gearModel(id)
      if (gpu) compactGear(model)
      models.set(id, [model])
    }
    for (const part of models.get(id)) socket.add(part)
    selected = id
  }
}
const up = new T.Vector3(0, 1, 0),
  cord = new T.Vector3()
export function articulate(socket, id, pose, stock) {
  if (
    !pose ||
    id === 'ember' || id === 'nova' || id === 'shard' ||
    id === 'flare' ||
    id === 'lance' ||
    id === 'sword' ||
    id === 'arc'
  )
    return
  const model = socket.children.find((o) => o.name === id)
  if (!model) return
  const { draw, drop, chant, release } = pose
  if (id === 'bow') {
    const arrow = model.getObjectByName('arrow')
    arrow.position.z = -0.14 + 0.25 * draw
    arrow.visible = !!stock.arrows && !release && !(pose.phase >= 0.68)
    for (const sign of [-1, 1]) {
      const part = model.getObjectByName(sign > 0 ? 'top' : 'bottom')
      cord.set(0.024, -sign * 0.7, 0.08 + 0.25 * draw)
      part.scale.y = cord.length()
      part.position.set(0.012, sign * 0.35, 0.17 + 0.125 * draw)
      part.quaternion.setFromUnitVectors(up, cord.normalize())
    }
  } else if (id === 'ak') {
    const mag = model.getObjectByName('mag')
    const spent = model.getObjectByName('spent')
    const t = pose.phase || 0
    const fall = T.MathUtils.clamp((t - 0.39) / 0.26, 0, 1)
    spent.visible = t >= 0.25 && t < 0.65
    mag.visible = t < 0.25 || t >= 0.47
    if (spent.visible) {
      const travel = t < 0.39 ? drop : 0.9
      spent.position.set(
        -0.06 * travel + 0.18 * fall,
        -0.23 * travel - 0.98 * fall * fall,
        0.065 * travel - 0.26 * fall,
      )
      spent.rotation.set(-0.22 * travel + 1.48 * fall, 0, 0.65 * fall)
    }
    mag.position.set(-0.135 * drop, -0.23 * drop, 0.09 * drop)
    mag.rotation.x = -0.22 * drop
  } else {
    const open = 0.19 - 0.125 * chant + 0.18 * release
    model.getObjectByName('recto').rotation.z = open
    model.getObjectByName('verso').rotation.z = -open
    const rune = model.getObjectByName('rune')
    rune.rotation.y = chant * 3.5 + release * 0.8
    rune.position.set(0, 0.083 * chant, -0.27 * release)
    rune.scale.setScalar(1 + 0.62 * chant + 0.35 * release)
  }
}
export function supportPoint(v, id, p) {
  if (id === 'bow') return v.set(0.024, 0, 0.21 + 0.25 * p.draw)
  if (id === 'book')
    return v.set(
      -0.115 -
        0.075 * p.chant -
        0.055 * Math.sin((p.phase || 0) * Math.PI * 2) * p.chant,
      0.04 + 0.23 * p.chant,
      -0.055 * p.release,
    )
  return v.set(
    -(0.06 + 0.075 * T.MathUtils.smoothstep(p.phase || 0, 0.38, 0.47)) * p.drop,
    0.078 - 0.141 * p.reach - 0.27 * p.drop,
    -0.274 + 0.094 * p.reach + 0.09 * p.drop,
  )
}
