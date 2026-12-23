import { gearModel } from '../actors/gear.js'
import { compactGear } from '../render/mobile.js'
import * as T from '../../vendor/three/three.js'
import { g, B, Y, iron, black, brass, orange, lit } from '../core/geometry.js'
import { sign } from './alley.js'
import { batchStatic } from '../render/batch.js'
export const swarm = [
  ['runner', 0, 735],
  ['runner', -2, 738],
  ['spitter', 2, 741],
  ['runner', 1, 746],
  ['spitter', -2, 751],
  ['runner', 0, 754],
]
export function tunnel(scene, gpu, state) {
  const root = g(scene),
    hall = g(scene, 0, -4.8, 720),
    walls = [],
    ice = lit(0x77fcff),
    warm = lit(0xffd28b)
  hall.userData.fixed = true
  hall.updateWorldMatrix(true, false)
  function wall(x, z, w, d) {
    const o = B(hall, 0x203039, x, 2.5, z, w, 5.5, d)
    walls.push(new T.Box3().setFromObject(o).expandByScalar(0.18))
  }
  wall(0, -1.5, 10, 0.32)
  wall(0, 37.2, 10, 0.32)
  B(hall, black, 0, 5, 18, 10, 0.3, 40)
  B(hall, 0x233037, 0, -0.14, 18, 10, 0.28, 40)
  for (let i = -1; i < 37; i++) B(hall, iron, 0, 0.022, i, 3.9, 0.044, 0.25)
  for (const s of [-1, 1]) {
    wall(s * 4.8, 18, 0.35, 40)
    B(hall, 0x809c9f, s * 1.19, 0.075, 18, 0.12, 0.12, 39)
    B(hall, brass, s * 3.38, 0.04, 18, 0.08, 0.08, 39)
    for (const y of [1, 1.34, 3.08])
      Y(
        hall,
        y === 1 ? brass : iron,
        s * 4.25,
        y,
        18,
        0.21,
        39,
        0.21,
      ).rotation.x = Math.PI / 2
    for (let i = 0; i < 10; i++) {
      const z = i * 4
      B(hall, 0x384851, s * 4.13, 1.62, z, 0.28, 3.2, 0.34)
      B(hall, 0x384851, s * 3.32, 3.97, z, 0.32, 2.54, 0.36).rotation.z =
        s * 0.78
      B(hall, i % 3 === 0 ? orange : warm, s * 3.94, 2.44, z, 0.09, 0.73, 0.13)
      B(hall, ice, s * 1.9, 4.72, z, 0.11, 0.09, 2.8)
      B(
        hall,
        i % 3 === 0 ? orange : 0x3d6069,
        s * 2.91,
        0.018,
        z,
        0.085,
        0.026,
        1.4,
      )
    }
  }
  sign(hall, '06   HẦM TÀU ĐIỆN', 0, 3.52, 8, 5.6, 1, '#994223')
  sign(hall, 'CẤP ĐIỆN   ↑', 0, 3.52, 24, 4.1, 0.86, '#165460')
  sign(hall, 'GA MƯA', 0, 2.2, -1.27, 3, 0.77, '#165460')
  B(hall, iron, 0, 1.28, 36.71, 2.7, 2.56, 0.6)
  sign(hall, 'CẦU DAO', 0, 1.8, 36.36, 2.3, 0.65, '#994223')
  const portal = g(root, 3, -4.8, 756.38)
  sign(portal, 'TOA 07', 0, 2.75, 0, 2.27, 0.61, '#963721')
  for (const x of [-1, 1]) B(portal, ice, x, 1.2, 0, 0.06, 2.4, 0.06)
  const shutter = B(portal, iron, 0, 1.2, 0.04, 2, 2.4, 0.12)
  const reward = g(root),
    gun = gearModel('lance')
  reward.add(gun)
  if (gpu) compactGear(gun)
  Y(reward, orange, 0, 0.085, 0, 1.34, 0.045, 1.34)
  sign(reward, 'XUYÊN TÂM', 0, 1.61, 0, 2.18, 0.53, '#9a4021')
  const lights = g(root)
  lights.name = 'railLights'
  shutter.name = 'trainShutter'
  for (let z = 720; z <= 756; z += 4)
    B(lights, ice, 0, 0.054, z, 0.64, 0.018, 0.11)
  B(lights, ice, 0, 1.1, 756.31, 1.7, 0.16, 0.05)
  lights.position.y = -4.8
  if (gpu) {
    batchStatic(hall, [], true)
    batchStatic(lights)
  }
  return {
    root,
    hall,
    walls,
    update(t = 0) {
      shutter.visible = !state.power
      reward.visible = !!state.lanceDrop
      if (reward.visible) {
        reward.position.set(state.lanceDrop.x, -4.8, state.lanceDrop.z)
        gun.position.y = 0.94 + 0.071 * Math.sin(3 * t)
        gun.rotation.y = Math.PI / 2 + 0.45 * Math.sin(t)
      }
      lights.visible = !!state.power
    },
  }
}
