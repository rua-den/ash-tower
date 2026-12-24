import { gearModel } from '../actors/gear.js'
import { compactGear } from '../render/mobile.js'
import * as T from '../../vendor/three/three.js'
import { g, B, Y, lit, black, iron, brass } from '../core/geometry.js'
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
export const iceGuard = [
  ['runner',-2,2411], ['wisp',2,2413], ['apprentice',-4,2415],
  ['charger',0,2417], ['apprentice',4,2419], ['bell',-2,2421],
]
export const forgeGuard = [
  ['runner',-1,2172], ['runner',1,2172], ['wisp',3,2175],
  ['acolyte',-3,2177], ['charger',0,2180], ['acolyte',3,2181],
]
export const starGuard = [
  ['wisp', -3, 1932], ['runner', 3, 1933], ['wisp', 2, 1936],
  ['bell', -4, 1938], ['spitter', 4, 1941], ['wisp', 0, 1942],
]
export const jadeGuard = [
  ['runner', -2, 1692], ['runner', 2, 1692], ['charger', 0, 1696],
  ['spitter', -4, 1699], ['bell', 4, 1700],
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
export function tower(scene, gpu, state, inner = false, upper = false, sky = false, furnace = false, ice = false) {
  const z = ice ? 2400 : furnace ? 2160 : sky ? 1920 : upper ? 1680 : inner ? 1440 : 1200,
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
  B(hall, ice ? 0x256b89 : furnace ? 0x4e2017 : sky ? 0x26274f : upper ? 0x155c61 : inner ? 0x80211e : 0x24323b, 0, 0.012, len / 2, 3.72, 0.023, len + 3)
  for (let j = 0; j < len; j += 2)
    B(hall, black, 0, 0.003, j, w * 2, 0.012, 0.033)
  for (const s of [-1, 1]) {
    wall(s * w, len / 2, 0.34, len + 4, inner ? jade : iron, ice ? 0.9 : furnace ? 7 : sky ? 1.1 : inner ? 7 : 1.1)
    B(hall, brass, s * 1.8, 0.036, len / 2, 0.071, 0.028, len + 3)
    for (let j = 0; j < len; j += 4) {
      const x = s * (w - 0.5)
      Y(hall, vermilion, x, 2.38, j, 0.62, 4.76, 0.62)
      for (const y of [0.22, 4.21]) Y(hall, brass, x, y, j, 0.83, 0.23, 0.83)
      B(hall, jade, x, 4.62, j, 2.1, 0.26, 1.43)
      Y(hall, ice || (upper && !furnace) ? mint : fire, x - s * 0.77, 3.87, j, 0.55, 0.88, 0.55)
      Y(hall, light, x - s * 0.77, 3.36, j, 0.28, 0.18, 0.28)
      if (!inner) {
        const height = 4 + ((j * 7 + s * 3 + 20) % 11)
        B(hall, 0x243c47, s * 15, height / 2, j, 6, height, 3.87)
        for (let k = 1; k < height; k += 2)
          B(hall, brass, s * 11.96, k, j, 0.1, 0.4, 2.7)
      }
    }
  }
  sign(hall, ice ? 'TẦNG 04' : furnace ? 'TẦNG 03' : sky ? 'TẦNG 02' : upper ? 'TẦNG 01' : inner ? 'SÂN GA' : 'TOA 07', 0, 2.08, -1.33, 2.9, 0.74, '#174845')
  const lamp = g(root, 0, -4.8, z + len - 0.21)
  let drop, gun
  if (ice) {
    const frost = lit(0xa2ecff)
    sign(hall, '05   CẦU BĂNG', 0, 4.7, len, 6.4, 1, '#193e62')
    for (const side of [-1,1]) {
      B(hall,frost,side*5.7,0.03,len/2,0.085,0.04,len+2)
      for(let j=0;j<=24;j+=4) {
        const x = side*5.5
        B(hall,0x4397bd,x,3,j,0.45,6.5,0.46).rotation.z=side*0.36
        B(hall,frost,side*3.15,6.1,j,3.1,0.13,0.2).rotation.z=side*0.32
        for(let k=0;k<4;k++){
          const h=5+(j*3+k*7)%9
          B(hall, k%2 ? 0x375886 : 0x598cb4,side*(11+k),h/2-4,j+k,1.42,h,1.42).rotation.z=side*0.18
        }
      }
    }
    Y(hall,iron,0,0.51,len-1,2.35,1.02,2.35)
    for(let i=-2;i<=2;i++)
      B(hall,0x4282b7,i*0.43,1.9,len-1,0.42,3.3-Math.abs(i)*0.64,0.44).rotation.z=-i*0.24
    B(lamp,frost,0,2.26,-1.2,1.1,1.1,0.18)
  } else if (furnace) {
    drop = g(root)
    gun = gearModel('ember')
    if (gpu) compactGear(gun)
    drop.add(gun)
    Y(drop, fire, 0, 0.06, 0, 1.25, 0.044, 1.25)
    sign(drop, 'HỒNG TÂM', 0, 1.6, 0, 2.3, 0.52, '#8e1a37')
    sign(hall, '04   LÒ NHẬT HỎA', 0, 4.87, len, 6.7, 1, '#872912')
    B(hall,black,0,7,len/2,w*2,0.3,len+4)
    for (const s of [-1,1]) {
      B(hall,fire,s*4.7,0.025,len/2,0.36,0.03,len+2)
      for (let j=2;j<len;j+=4) {
        B(hall,fire,s*6.39,2.4,j,0.2,4,2.4)
        for(let k=-2;k<=2;k++)
          B(hall,iron,s*6.2,2.4,j+k*0.48,0.3,4.4,0.18)
        B(hall,brass,s*3.7,5.62,j,7.6,0.3,0.5).rotation.z=-s*0.24
      }
    }
    for(let i=0;i<5;i++)
      Y(hall,i%2 ? brass : iron,0,0.22+i*0.39,len-0.91,3-i*0.21,0.39,3-i*0.21)
    for(let i=-3;i<=3;i++)
      B(lamp,i%2 ? fire : light,i*0.25,2.48,-0.75,0.24,2.2-Math.abs(i)*0.36,0.31).rotation.z=-i*0.12
  } else if (sky) {
    drop = g(root)
    gun = gearModel('nova')
    if (gpu) compactGear(gun)
    drop.add(gun)
    Y(drop, fire, 0, 0.06, 0, 1.25, 0.044, 1.25)
    sign(drop, 'NHẬT THỰC', 0, 1.6, 0, 2.3, 0.52, '#963718')
    const blue = lit(0x97eaff)
    sign(hall, '03   ĐÀI TINH TÚ', 0, 4.8, len, 6.8, 1, '#253465')
    for (const side of [-1,1]) {
      for (let j=0; j<12; j++) {
        const h = 3 + (j*7)%11
        B(hall, 0x192441, side*14, h/2-3, j*2.4, 5, h, 2.2)
        B(hall, blue, side*11.45, h-3.5, j*2.4, 0.1, 0.09, 1.8)
      }
      for (let j=1;j<len;j+=3)
        B(hall, blue, side*1.5, 0.04, j, 0.21, 0.02, 0.21).rotation.y = Math.PI/4
    }
    Y(hall, brass, 0, 0.52, len-0.85, 2.3, 1.04, 2.3)
    for (let i=0;i<16;i++) {
      const a=i*Math.PI/8
      B(hall, i%4 ? brass : blue, 1.58*Math.sin(a), 2.65+1.58*Math.cos(a), len-0.85,
        0.64, i%4 ? 0.09 : 0.22, 0.18).rotation.z = -a
    }
    for (let i=0;i<4;i++)
      B(lamp, blue, 0, 2.65, -0.8, 0.14, i%2 ? 1.65 : 2.55, 0.14).rotation.z = i*Math.PI/4
  } else if (upper) {
    drop = g(root)
    gun = gearModel('shard')
    if (gpu) compactGear(gun)
    drop.add(gun)
    Y(drop, mint, 0, 0.06, 0, 1.25, 0.044, 1.25)
    sign(drop, 'TINH TÚ', 0, 1.6, 0, 1.85, 0.52, '#135570')
    sign(hall, '02   HÀNH LANG NGỌC', 0, 4.65, len, 7, 1, '#105759')
    for (const s of [-1, 1]) {
      for (let j = 2; j < len; j += 4) {
        B(hall, brass, s * 6.43, 3, j, 0.14, 2.3, 2.3).rotation.x = Math.PI / 4
        B(hall, mint, s * 6.32, 3, j, 0.12, 2, 2).rotation.x = Math.PI / 4
        B(hall, jade, s * 6.21, 3, j, 0.12, 1.72, 1.72).rotation.x = Math.PI / 4
      }
    }
    Y(hall, black, 0, 0.7, len - 0.8, 2.2, 1.4, 2.2)
    Y(hall, brass, 0, 1.42, len - 0.8, 2.4, 0.14, 2.4)
    B(hall, jade, 0, 2.6, len - 0.8, 1.4, 1.4, 0.6).rotation.z = Math.PI / 4
    B(lamp, mint, 0, 2.6, -1, 1, 1, 0.2)
  } else if (inner) {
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
  if (gpu) batchStatic(hall, [], true)
  return {
    root,
    hall,
    walls,
    update(t) {
      if (drop) {
        const loot = furnace ? state.emberDrop : sky ? state.novaDrop : state.shardDrop
        drop.visible = !!loot
        if (drop.visible) {
          drop.position.set(loot.x, -4.8, loot.z)
          gun.position.y = 0.94 + Math.sin(t*3)*0.07
          gun.rotation.y = 1.57 + Math.sin(t)*0.45
        }
      }
      if (ice) lamp.children[0].rotation.z = t*0.65
      else if (furnace && state.fire) lamp.scale.y = 1 + 0.045*Math.sin(t*8)
      lamp.visible = ice ? state.thawed : furnace ? state.fire : sky ? state.aligned : upper ? state.prism : inner ? state.lit : state.gateClear
      if (inner && !sky) lamp.children[0].rotation.z = 0.785 + t * 0.57
    },
  }
}
