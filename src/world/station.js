import { gearModel } from '../actors/gear.js'
import { compactGear } from '../render/mobile.js'
import * as T from '../../vendor/three/three.js'
import { B, Y, g, lit, black, iron, brass, orange } from '../core/geometry.js'
import { batchStatic } from '../render/batch.js'
import { sign } from './alley.js'
const cyan = lit(0x69fbea),
  warm = lit(0xffde9e),
  blue = lit(0x498caa)
export function station(scene, gpu, state) {
  const root = g(scene),
    hall = g(scene, 0, -4.8, 480),
    walls = []
  hall.userData.fixed = true
  hall.updateWorldMatrix(true, false)
  function wall(x, z, w, d, c) {
    const o = B(hall, c, x, 2.5, z, w, 5, d)
    walls.push(new T.Box3().setFromObject(o).expandByScalar(0.14))
  }
  B(hall, 0x24363e, 0, -0.12, 17, 14, 0.24, 39)
  wall(0, -1.45, 15, 0.32, 0x15313c)
  wall(0, 36, 15, 0.32, 0x18323e)
  sign(hall, 'KHO 47', 0, 2.25, -1.24, 3.6, 0.8).rotation.y = 0
  sign(hall, 'TRẠM BƠM', 0, 3.55, 35.78, 7.6, 1.55, '#185b64')
  B(hall, iron, 0, 1.1, 35.31, 2.35, 2.2, 0.85)
  sign(hall, 'MÁY BƠM', 0, 1.62, 34.85, 2, 0.54, '#92412c')
  const lamp = B(root, orange, 0, -3.87, 514.84, 1.65, 0.16, 0.08)
  B(hall, warm, 0, 0.019, 7, 13.15, 0.021, 0.082)
  for (let i = 0; i < 19; i++)
    B(hall, black, 0, 0.003, 2 * i, 13.7, 0.006, 0.018)
  for (const s of [-1, 1]) {
    wall(s * 7.68, 17, 1, 39, 0x102936)
    // Trains on either side of the island platform.
    B(hall, s === 1 ? 0x126979 : 0x923927, 7.02 * s, 1.66, 17, 0.42, 3.32, 39)
    B(hall, warm, 6.79 * s, 0.79, 17, 0.04, 0.082, 39)
    B(hall, brass, 5.93 * s, 0.011, 17, 0.29, 0.02, 37)
    B(hall, black, 3.55 * s, 0.006, 17, 0.075, 0.011, 37)
    B(hall, iron, 5.55 * s, 5.33, 17, 4.9, 0.24, 39)
    B(hall, cyan, s * 3.08, 5.27, 17, 0.067, 0.09, 39)
    for (let j = 0; j < 12; j++) {
      const z = 3 * j + 0.36
      B(hall, black, s * 6.77, 1.91, z, 0.08, 1.59, 2.68)
      for (const k of [-1, 1])
        B(
          hall,
          (j + (s + 1)) % 4 === 0 ? warm : blue,
          s * 6.72,
          1.96,
          z + 0.647 * k,
          0.04,
          1.26,
          1.2,
        )
      if (j % 3 === 1) {
        B(hall, iron, 6.46 * s, 2.66, z, 0.27, 5.32, 0.37)
        B(hall, iron, 0, 5.17, z, 13.3, 0.21, 0.28)
        B(hall, warm, 4.59 * s, 5.03, z, 0.14, 0.09, 4.1)
      }
      const c = s === 1 ? 0x225860 : 0x5a3731
      for (let k = 0; k < 4; k++)
        B(
          hall,
          c,
          s * (4.8 + 0.23 * k),
          0.011,
          z + 0.07 * k,
          0.18,
          0.009,
          1.46 + 0.42 * Math.sin(j + k),
        )
    }
  }
  for (const z of [10, 24]) {
    sign(
      hall,
      z === 10 ? '05    GA MƯA    ↑' : 'CUỐI GA    ↑',
      0,
      4.25,
      z,
      5.2,
      1,
      '#10464e',
    )
    for (const s of [-1, 1]) Y(hall, black, s * 2, 4.94, z, 0.046, 0.56, 0.046)
  }
  const door = g(root, -4, -4.8, 515.43)
  sign(door, '06   HẦM   ↓', 0, 2.72, 0, 2.7, 0.67, '#165460')
  for (const x of [-1.25, 1.25]) B(door, cyan, x, 1.18, 0, 0.09, 2.35, 0.09)
  const shutter = B(door, iron, 0, 1.18, 0.05, 2.4, 2.36, 0.14)
  const reward = g(root),
    gun = gearModel('arc')
  reward.add(gun)
  if (gpu) compactGear(gun)
  Y(reward, cyan, 0, 0.05, 0, 1.13, 0.035, 1.13)
  sign(reward, 'LÔI TUYẾN', 0, 1.63, 0, 2.26, 0.51, '#166472')
  // One line batch for rain under the open skylight.
  let rain
  if (gpu) {
    const v = []
    for (let i = 0; i < 280; i++) {
      const x = 5.9 * Math.random() - 2.95,
        y = Math.random() * 6,
        z = Math.random() * 36
      v.push(x, y, z, x + 0.026, y + 0.22, z)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    rain = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: 0x98deef,
        transparent: true,
        opacity: 0.32,
      }),
    )
    root.add(rain)
    batchStatic(hall, [], true)
  }
  return {
    root,
    hall,
    walls,
    update(t) {
      shutter.visible = !state.pumped
      reward.visible = !!state.arcDrop
      if (reward.visible) {
        reward.position.set(state.arcDrop.x, -4.8, state.arcDrop.z)
        gun.position.y = 0.96 + 0.07 * Math.sin(3 * t)
        gun.rotation.y = Math.PI / 2 + 0.47 * Math.sin(t)
      }
      lamp.material = state.pumped ? cyan : orange
      if (rain) rain.position.set(0, -4.8 - ((t * 6) % 1), 480)
    },
  }
}
