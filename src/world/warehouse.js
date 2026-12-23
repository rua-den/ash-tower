import { crate } from './depot.js'
import * as T from '../../vendor/three/three.js'
import { B, E, Y, g, lit, iron, brass, black } from '../core/geometry.js'
import { gearModel } from '../actors/gear.js'
import { gate, arsenal } from './depot.js'
import { batchStatic } from '../render/batch.js'
import { sign } from './alley.js'
const lime = lit(0x72f9ce),
  amber = lit(0xffb35c),
  chalk = lit(0xffebc1)
export function warehouse(scene, gpu, state) {
  const entry = g(scene, gate.x, -4.8, gate.z + 0.6)
  B(entry, iron, 0, 0.72, 0, 1.7, 1.44, 0.27)
  sign(entry, 'KHO 47', 0, 1.08, -0.15, 1.55, 0.58, '#983422')
  B(entry, lime, 0, 1.54, 0, 1.7, 0.09, 0.29)
  const hall = g(scene, 0, -4.8, 240)
  hall.userData.fixed = true
  const walls = []
  hall.updateWorldMatrix(true, false)
  function wall(x, y, z, w, h, d, c) {
    const o = B(hall, c, x, y, z, w, h, d)
    walls.push(new T.Box3().setFromObject(o).expandByScalar(0.13))
  }
  B(hall, 0x39474b, 0, -0.19, 15, 20, 0.38, 35)
  wall(0, 3, -1.2, 20, 6, 0.3, 0x20353e)
  wall(0, 3, 33, 20, 6, 0.4, 0x192e39)
  B(hall, 0x472a26, 0, 1.66, -1, 4, 3.3, 0.19)
  sign(hall, 'BẾN ĐÈN', 0, 3.8, -0.87, 3.6, 0.79).rotation.y = 0
  sign(hall, 'KHO 47', 0, 4.1, 32.72, 7, 1.58, '#993824')
  B(hall, 0x0e2028, 0, 1.5, 32.73, 6, 3, 0.2)
  for (let i = 0; i < 14; i++) B(hall, iron, 0, 0.2 * i, 32.6, 5.9, 0.035, 0.08)
  for (let i = 0; i < 17; i++) {
    B(hall, black, 0, 0.006, i * 2 - 1, 19, 0.01, 0.019)
    for (const s of [-1, 1])
      B(
        hall,
        i % 2 ? 0xe1ab4f : 0xeeeecc,
        s * 2.5,
        0.013,
        i * 2,
        0.129,
        0.012,
        1.15,
      )
  }
  for (const side of [-1, 1]) {
    wall(9.7 * side, 3, 16, 0.34, 6, 35, 0x223842)
    for (let i = 0; i < 6; i++) {
      const z = 1 + i * 6
      B(hall, 0x763b27, 9.33 * side, 3.6, z, 0.35, 7.2, 0.38)
      B(hall, iron, 5 * side, 7.35, z, 10.5, 0.36, 0.3).rotation.z =
        -side * 0.13
      B(hall, chalk, side * 4.4, 6.76, z, 3, 0.09, 0.14)
      B(hall, side < 0 ? amber : lime, 9.1 * side, 4.38, z, 0.22, 0.98, 0.16)
      B(hall, 0x162833, side * 6.45, 6.52, z, 7.3, 0.16, 6.02)
    }
    for (let i = 0; i < 4; i++) {
      const z = 5 + i * 7.2
      const color = [0x8c3927, 0x235359, 0x9d6829, 0x2c414d][
        side === 1 ? i : 3 - i
      ]
      B(hall, color, side * 10.2, 1.52, z, 2, 3.04, 6.16)
      for (let k = 0; k < 14; k++)
        B(hall, color, side * 9.17, 1.5, z - 2.85 + k * 0.43, 0.14, 2.92, 0.15)
      B(hall, brass, side * 9.08, 0.27, z, 0.13, 0.13, 6)
    }
    for (const z of [12, 23]) {
      B(hall, 0x60422c, side * 1.1, 0.017, z, 2, 0.023, 0.22).rotation.y =
        side * 0.45
      E(hall, amber, side * 3, 5.9, z, 0.21, 0.33, 0.21)
      Y(hall, black, side * 3, 6.6, z, 0.04, 1.3, 0.04)
    }
  }
  B(hall, lime, 0, 0.024, 11, 18, 0.018, 0.073)
  const drops = arsenal.slice(1).map((w) => {
    const stand = g(scene, w.x, -4.8, w.z)
    Y(stand, iron, 0, 0.28, 0, 1.38, 0.56, 1.38)
    Y(stand, lit(w.color), 0, 0.575, 0, 1.35, 0.035, 1.35)
    const item = gearModel(w.id)
    item.rotation.y = Math.PI / 2
    stand.add(item)
    sign(stand, w.name.toUpperCase(), 0, 2.12, 0, 1.83, 0.48, '#11282c')
    return { item, stand, w }
  })
  const box = g(scene, crate.x, -4.8, crate.z)
  B(box, iron, 0, 0.37, 0, 1.42, 0.74, 0.88)
  for (const x of [-0.47, 0.47]) B(box, brass, x, 0.39, 0, 0.084, 0.81, 0.91)
  B(box, lime, 0, 0.43, -0.45, 0.52, 0.083, 0.03)
  sign(box, 'TIẾP ĐẠN', 0, 1.19, 0, 1.74, 0.45, '#16473f')
  const loot = g(scene),
    core = new T.Mesh(new T.OctahedronGeometry(0.24), amber)
  loot.add(core)
  Y(loot, lime, 0, 0.04, 0, 0.97, 0.034, 0.97)
  sign(loot, 'LÕI GIÁM KHO', 0, 1.49, 0, 2.1, 0.51, '#75451d')
  const door = g(scene, 0, -4.8, 272.4)
  sign(door, 'GA MƯA  →', 0, 2.1, 0, 3.64, 0.78)
  for (const x of [-2, 2]) B(door, lime, x, 1.41, 0, 0.1, 2.82, 0.12)
  if (gpu) batchStatic(hall, [], true)
  return {
    walls,
    update(t, active, rail = false) {
      entry.visible = state.signal && !active && !rail
      door.visible = active && state.core
      loot.visible = active && !!state.drop
      if (loot.visible) {
        loot.position.set(state.drop.x, -4.8, state.drop.z)
        core.position.y = 0.85 + 0.093 * Math.sin(3 * t)
        core.rotation.set(0.35, t * 1.9, 0.24)
      }
      hall.visible = active
      box.visible = active
      for (const { item, stand, w } of drops) {
        stand.visible = active && !state.gear.includes(w.id)
        if (!stand.visible) continue
        item.position.y = 1.32 + 0.065 * Math.sin(2 * t + w.x)
        item.rotation.y = Math.PI / 2 + 0.42 * Math.sin(t)
      }
    },
  }
}
