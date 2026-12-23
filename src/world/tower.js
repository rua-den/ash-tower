import * as T from '../../vendor/three/three.js'
import { g, B, Y, lit, black, iron, brass } from '../core/geometry.js'
import { gearModel } from '../actors/gear.js'
import { sign } from './alley.js'
import { batchStatic } from '../render/batch.js'
const vermilion = 0x882922,
  jade = 0x163b39,
  light = lit(0xffd27c),
  fire = lit(0xff572d),
  mint = lit(0x62fff0)
export const plaza = [
  ['runner', 0, 1215],
  ['bell', -4, 1218],
  ['charger', 3, 1221],
  ['runner', -2, 1225],
  ['bell', 4, 1229],
  ['spitter', 0, 1232],
]
export const keepers = [
  ['bell', 0, 1454],
  ['charger', 3, 1456],
  ['charger', -3, 1456],
  ['bell', 0, 1461],
]
// Curved tips are separate pitched rafters to keep the roof silhouette visible from below.
function pagoda(h) {
  for (let i = 0; i < 7; i++) {
    const y = 5.7 + i * 3.24,
      w = 10.6 - i * 1.19
    B(h, vermilion, 0, y - 1.38, 42, w * 1.33, 2.84, 8)
    for (let j = -3; j <= 3; j++)
      B(h, light, j * w * 0.18, y - 1.42, 37.91, w * 0.081, 1.57, 0.1)
    B(h, jade, 0, y, 42, w * 1.62, 0.62, 11)
    B(h, brass, 0, y - 0.28, 36.44, w * 1.66, 0.16, 0.17)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x = s * w * (0.84 + k * 0.085),
          lift = k * k * 0.16
        B(h, jade, x, y + lift, 42, w * 0.122, 0.52, 11).rotation.z =
          s * (0.17 + k * 0.24)
        B(
          h,
          light,
          x,
          y + lift - 0.25,
          36.45,
          w * 0.122,
          0.085,
          0.11,
        ).rotation.z = s * (0.17 + k * 0.24)
      }
      Y(h, fire, s * w * 0.92, y - 0.56, 36.9, 0.45, 0.72, 0.45)
    }
  }
  Y(h, brass, 0, 26, 42, 0.21, 4, 0.21)
  Y(h, light, 0, 27.9, 42, 0.72, 0.75, 0.72)
}
export function tower(scene, gpu, state, inner = false) {
  const z = inner ? 1440 : 1200,
    len = inner ? 25 : 37,
    w = inner ? 6.7 : 8.25
  const root = g(scene),
    hall = g(scene, 0, -4.8, z),
    walls = []
  hall.userData.fixed = true
  hall.updateWorldMatrix(true, false)
  function wall(x, t, a, b, c, height) {
    const o = B(hall, c, x, height / 2, t, a, height, b)
    walls.push(new T.Box3().setFromObject(o).expandByScalar(0.16))
  }
  wall(0, -1.6, w * 2, 0.4, iron, 4.3)
  wall(0, len + 0.4, w * 2, 0.5, vermilion, 5.5)
  B(hall, 0x334047, 0, -0.13, len / 2, w * 2, 0.26, len + 4)
  B(hall, inner ? 0x80211e : 0x24323b, 0, 0.012, len / 2, 3.72, 0.023, len + 3)
  for (let j = 0; j < len; j += 2)
    B(hall, black, 0, 0.003, j, w * 2, 0.012, 0.033)
  for (const s of [-1, 1]) {
    wall(s * w, len / 2, 0.34, len + 4, inner ? jade : iron, inner ? 7 : 1.1)
    B(hall, brass, s * 1.8, 0.036, len / 2, 0.071, 0.028, len + 3)
    for (let j = 0; j < len; j += 4) {
      const x = s * (w - 0.5)
      Y(hall, vermilion, x, 2.38, j, 0.62, 4.76, 0.62)
      for (const y of [0.22, 4.21]) Y(hall, brass, x, y, j, 0.83, 0.23, 0.83)
      B(hall, jade, x, 4.62, j, 2.1, 0.26, 1.43)
      Y(hall, fire, x - s * 0.77, 3.87, j, 0.55, 0.88, 0.55)
      Y(hall, light, x - s * 0.77, 3.36, j, 0.28, 0.18, 0.28)
      if (!inner) {
        const height = 4 + ((j * 7 + s * 3 + 20) % 11)
        B(hall, 0x243c47, s * 15, height / 2, j, 6, height, 3.87)
        for (let k = 1; k < height; k += 2)
          B(hall, brass, s * 11.96, k, j, 0.1, 0.4, 2.7)
      }
    }
  }
  sign(hall, inner ? 'SÂN GA' : 'TOA 07', 0, 2.08, -1.33, 2.9, 0.74, '#174845')
  const lamp = g(root, 0, -4.8, z + len - 0.21)
  if (inner) {
    B(hall, black, 0, 7, len / 2, w * 2, 0.3, len + 4)
    for (let j = 0; j < len; j += 4)
      B(hall, vermilion, 0, 5.8, j, w * 2, 0.51, 0.42)
    sign(hall, '01   ĐIỆN CHUÔNG', 0, 4.38, len, 6.55, 1.12, '#752017')
    Y(hall, black, 0, 0.48, len - 0.57, 3, 0.96, 3)
    Y(hall, brass, 0, 2.16, len - 0.57, 1.83, 2.27, 1.83)
    for (const y of [1.13, 1.46, 2.94])
      Y(hall, light, 0, y, len - 0.57, 2.1, 0.1, 2.1)
    B(lamp, mint, 0, 2.08, -1.38, 0.78, 0.78, 0.1).rotation.z = 0.785
  } else {
    pagoda(hall)
    // The arriving train remains on the west track.
    B(hall, 0xacc3bb, 10.24, 1.61, 13, 3.31, 3.56, 27)
    B(hall, vermilion, 8.56, 1.28, 13, 0.1, 0.19, 27)
    B(hall, jade, 10.24, 3.44, 13, 3.47, 0.19, 27)
    for (let j = 1; j < 26; j += 3) {
      B(hall, iron, 8.54, 2.24, j, 0.11, 1.27, 2.68)
      B(hall, light, 8.45, 2.24, j, 0.09, 1.04, 2.44)
      B(hall, black, 8.37, 2.24, j, 0.08, 1.14, 0.066)
    }
    for (const s of [-1, 1]) {
      B(hall, brass, s * 6.32, 0.024, 17, 0.15, 0.026, 36)
      for (let j = 1; j < 36; j += 2)
        B(hall, light, s * 6.32, 0.049, j, 0.21, 0.02, 0.45)
    }
    for (const s of [-1, 1]) {
      B(hall, black, s * 1.45, 2.16, len, 2.89, 4.32, 0.29)
      B(hall, brass, s * 3, 2.13, len - 0.05, 0.29, 4.55, 0.45)
      B(lamp, mint, s * 2.78, 2.1, 0, 0.08, 4.2, 0.11)
    }
    sign(hall, '08   GA CHÂN THÁP', 0, 4.8, len - 0.19, 6.7, 0.93, '#76271c')
  }
  const relicStand = inner ? g(root, -2.9, -4.8, 1461.9) : null
  let drop, stairs
  if (inner) {
    drop = gearModel('chime')
    relicStand.add(drop)
    drop.scale.setScalar(1.35)
    Y(relicStand, brass, 0, 0.13, 0, 0.8, 0.26, 0.8)
    sign(relicStand, 'ÂM XOA', 0, 1.57, 0, 1.52, 0.46, '#233f35')
    stairs = g(root, 3.5, -4.8, 1462)
    for (const side of [-1, 1]) {
      Y(stairs, jade, side * 0.76, 1.3, 0, 0.27, 2.6, 0.27)
      B(stairs, mint, side * 0.76, 1.3, -0.15, 0.045, 2.35, 0.055)
    }
    B(stairs, brass, 0, 2.57, 0, 1.86, 0.21, 0.3)
    sign(stairs, '02 / RỪNG CHÌM', 0, 2.96, 0, 2.9, 0.62, '#244d43')
  }
  if (gpu) batchStatic(hall, [], true)
  return {
    root,
    hall,
    walls,
    update(t) {
      lamp.visible = inner ? state.lit : state.gateClear
      if (inner && state.expedition) {
        relicStand.visible =
          state.expedition.cantor && !state.gear.includes('chime')
        stairs.visible = state.gear.includes('chime')
        if (relicStand.visible) {
          drop.position.y = 0.88 + Math.sin(t * 2) * 0.08
          drop.rotation.y = t * 0.85
        }
      } else if (inner) {
        relicStand.visible = stairs.visible = false
      }
      if (inner) lamp.children[0].rotation.z = 0.785 + t * 0.57
    },
  }
}
