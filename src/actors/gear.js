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
  if (id === 'book') {
    for (const s of [-1, 1]) {
      const leaf = g(m, s * 0.101, 0.042, 0)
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
    B(m, amber, 0, 0.18, -0.15, 0.068, 0.012, 0.043)
    B(m, brass, 0, 0.031, -0.072, 0.018, 0.017, 0.09)
  }
  return m
}
export function rack(socket) {
  const original = [...socket.children]
  const models = ['book', 'bow', 'ak'].map((id) => gearModel(id))
  socket.add(...models)
  let selected
  return (id) => {
    if (id === selected) return
    selected = id
    for (const o of original) o.visible = id === 'sword'
    for (const m of models) m.visible = m.name === id
  }
}
const up = new T.Vector3(0, 1, 0),
  cord = new T.Vector3()
export function articulate(socket, id, pose, stock) {
  if (!pose || id === 'sword') return
  const model = socket.children.find((o) => o.name === id)
  if (!model) return
  const { draw, drop, chant, release } = pose
  if (id === 'bow') {
    const arrow = model.getObjectByName('arrow')
    arrow.position.z = 0.25 * draw
    arrow.visible = !!stock.arrows && !release
    for (const sign of [-1, 1]) {
      const part = model.getObjectByName(sign > 0 ? 'top' : 'bottom')
      cord.set(0, -sign * 0.7, 0.22 + 0.25 * draw)
      part.scale.y = cord.length()
      part.position.set(0, sign * 0.35, 0.24 + 0.125 * draw)
      part.quaternion.setFromUnitVectors(up, cord.normalize())
    }
  } else if (id === 'ak') {
    const mag = model.getObjectByName('mag')
    mag.position.set(-0.064 * drop, -0.265 * drop, 0.07 * drop)
    mag.rotation.x = -0.36 * drop
  } else {
    const rune = model.getObjectByName('rune')
    rune.rotation.y = chant * 3.5 + release * 0.8
    rune.position.set(0, 0.083 * chant, -0.27 * release)
    rune.scale.setScalar(1 + 0.62 * chant + 0.35 * release)
  }
}
export function supportPoint(v, id, p) {
  if (id === 'bow') return v.set(0.024, 0, 0.35 + 0.25 * p.draw)
  if (id === 'book')
    return v.set(
      -0.115 - 0.075 * p.chant,
      0.04 + 0.23 * p.chant,
      -0.17 * p.release,
    )
  return v.set(
    -0.064 * p.drop,
    0.078 - 0.141 * p.reach - 0.265 * p.drop,
    -0.36 + 0.18 * p.reach + 0.07 * p.drop,
  )
}
