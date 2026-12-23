import { gearModel } from '../actors/gear.js'
import { compactGear } from '../render/mobile.js'
import * as T from '../../vendor/three/three.js'
import { g, B, Y, lit, black, iron, brass } from '../core/geometry.js'
import { sign } from './alley.js'
import { batchStatic } from '../render/batch.js'
export const passengers = [
  ['charger', 0, 973],
  ['runner', -1, 976],
  ['spitter', 1.2, 979],
  ['charger', -0.8, 983],
  ['runner', 0.2, 986],
  ['charger', 1.2, 990],
]
export function train(scene, gpu, state) {
  const root = g(scene),
    hall = g(scene, 0, -4.8, 960),
    walls = []
  const cream = 0xc8c9b2,
    seat = 0x196172,
    window = 0x0a2332,
    red = 0xa53528
  const light = lit(0xffe5b2),
    ice = lit(0x58eccb),
    amber = lit(0xff873b)
  hall.userData.fixed = true
  hall.updateWorldMatrix(true, false)
  function wall(x, z, w, d) {
    const panel = B(hall, cream, x, 1.92, z, w, 4, d)
    walls.push(new T.Box3().setFromObject(panel).expandByScalar(0.19))
  }
  wall(0, -1.35, 6.5, 0.24)
  wall(0, 34.34, 6.5, 0.24)
  B(hall, 0x324749, 0, -0.11, 16.5, 6.5, 0.22, 36)
  B(hall, iron, 0, 3.94, 16.5, 6.5, 0.2, 36)
  const streaks = g(root, 0, -4.8, 960)
  for (const s of [-1, 1]) {
    wall(s * 3.14, 16.5, 0.18, 36)
    B(hall, brass, s * 1.69, 0.012, 16.5, 0.053, 0.021, 35)
    B(hall, red, s * 3, 2.86, 16.5, 0.12, 0.21, 35)
    B(hall, light, s * 1.55, 3.78, 16.5, 0.33, 0.08, 35)
    Y(hall, brass, s * 1.88, 3.14, 16.5, 0.071, 35, 0.071).rotation.x =
      Math.PI / 2
    for (let i = 0; i < 10; i++) {
      const z = 0.27 + i * 3.52
      B(hall, iron, s * 3, 1.91, z, 0.12, 1.47, 3.12)
      B(hall, window, s * 2.92, 1.91, z, 0.081, 1.33, 2.97)
      B(streaks, i % 2 ? ice : amber, s * 2.86, 1.95, z, 0.022, 0.057, 1.08)
      B(hall, black, s * 2.73, 0.26, z, 0.61, 0.49, 3.1)
      B(hall, seat, s * 2.59, 0.57, z, 0.83, 0.17, 3.15)
      B(hall, seat, s * 2.93, 0.94, z, 0.13, 0.72, 3.15)
      Y(hall, brass, s * 2.13, 1.91, z - 1.59, 0.055, 3.8, 0.055)
      for (let j = -1; j < 2; j++) {
        B(hall, black, s * 1.88, 2.97, z + j, 0.042, 0.42, 0.055)
        B(hall, amber, s * 1.88, 2.74, z + j, 0.084, 0.077, 0.28)
      }
    }
    for (const z of [15.7, 16.3, 16.9, 17.5]) {
      B(hall, black, s * 2.17, 1.9, z, 0.26, 3.8, 0.26)
      if (s === 1) B(hall, black, 0, 3.56, z, 4.58, 0.32, 0.26)
    }
  }
  sign(hall, '07   TÀU ĐÊM', 0, 3.11, 9, 3.8, 0.65, '#983d1b')
  sign(hall, 'BUỒNG LÁI', 0, 3.11, 25, 3.44, 0.63, '#155458')
  sign(hall, 'HẦM 06', 0, 2.15, -1.17, 2, 0.58, '#155458')
  B(hall, window, 0, 2.28, 34.12, 4.76, 1.97, 0.18)
  B(hall, iron, 0, 0.62, 33.74, 3.35, 1.24, 0.84)
  for (let i = -3; i <= 3; i++)
    B(hall, i % 2 ? ice : amber, i * 0.36, 1.28, 33.54, 0.23, 0.063, 0.17)
  const drop = g(root),
    gun = gearModel('flare')
  if (gpu) compactGear(gun)
  drop.add(gun)
  Y(drop, amber, 0, 0.06, 0, 1.25, 0.044, 1.25)
  sign(drop, 'HỎA LIÊN', 0, 1.58, 0, 1.98, 0.52, '#912d25')
  if (gpu) {
    batchStatic(hall, [], true)
    batchStatic(streaks, [], true)
  }
  return {
    root,
    hall,
    walls,
    update(t) {
      drop.visible = !!state.flareDrop
      if (drop.visible) {
        drop.position.set(state.flareDrop.x, -4.8, state.flareDrop.z)
        gun.position.y = 0.94 + 0.066 * Math.sin(t * 3)
        gun.rotation.y = 1.57 + 0.43 * Math.sin(t)
      }
      streaks.visible = !!state.departed
      streaks.position.z = 960 - ((t * 14) % 3.52)
    },
  }
}
