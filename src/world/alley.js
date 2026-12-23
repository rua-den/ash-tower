import { harbor } from './harbor.js'
import { batchStatic } from '../render/batch.js'
import * as T from '../../vendor/three/three.js'
import {
  g,
  B,
  E,
  Y,
  lit,
  iron,
  black,
  brass,
  tex,
  mesh,
  orange,
} from '../core/geometry.js'
import { items, ground, base } from './route.js'
const { PI } = Math
const mint = lit(0x7df6d5),
  warm = lit(0xffb456),
  light = lit(0xfff4d5)
export function sign(
  parent,
  text,
  x,
  y,
  z,
  w,
  h,
  bg = '#114540',
  fg = '#ffe6b1',
) {
  const map = tex(512, (q, n) => {
    q.fillStyle = bg
    q.fillRect(0, 0, n, n)
    q.strokeStyle = fg
    q.lineWidth = 4
    q.strokeRect(9, 18, 494, 476)
    q.fillStyle = fg
    q.font = 'bold 125px Arial'
    q.textAlign = 'center'
    q.textBaseline = 'middle'
    q.translate(256, 255)
    q.scale(1, w / h)
    q.fillText(text, 0, 0, 462)
  })
  const o = mesh(
    parent,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
    x,
    y,
    z,
  )
  o.rotation.y = PI
  return o
}
export function alley(scene, route, gpu) {
  const group = g(scene),
    walls = []
  const wall = (x, y, z, w, h, d, c) => {
    const o = B(group, c, x, y, z, w, h, d)
    walls.push(new T.Box3().setFromObject(o).expandByScalar(0.16))
    return o
  }
  const door = g(group, 0, 1.32, 11.96)
  B(door, 0x244646, 0, 0, 0, 3.37, 2.64, 0.12)
  const bars = g(door)
  for (let i = 0; i < 11; i++)
    B(bars, 0x406161, 0, i * 0.221 - 1.12, -0.076, 3.35, 0.032, 0.047)
  B(bars, warm, 0, 0, -0.096, 0.048, 2.58, 0.04)
  sign(bars, 'HẺM 17', 0, 0.28, -0.126, 1.4, 0.48)
  for (const s of [-1, 1]) {
    wall(s * 1.805, 1.51, 12, 0.215, 3.02, 0.36, iron)
    B(group, mint, s * 1.805, 1.55, 11.8, 0.055, 2.89, 0.036)
    wall(s * 3, -2.48, 15.99, 2.52, 5.34, 8, 0x425359)
    for (let i = 0; i <= 8; i++)
      Y(group, iron, s * 1.6, 0.97 - 0.6 * i - 0.5, 12 + i, 0.054, 1.07, 0.054)
    B(group, brass, s * 1.6, -1.46, 16, 0.085, 0.085, 9.35).rotation.x = 0.54
  }
  B(group, iron, 0, 2.98, 12, 4.18, 0.35, 0.72)
  sign(group, '↓  XUỐNG PHỐ', 0, 2.96, 11.626, 2.98, 0.38)
  for (let j = 0; j < 24; j++) {
    const z = 12 + (j + 0.5) / 3
    B(group, 0x515e5f, 0, ground(z) - 0.124, z, 3.56, 0.249, 0.34)
    if (j % 3 === 0)
      B(group, warm, 0, ground(z) + 0.005, z + 0.137, 3.46, 0.012, 0.038)
  }
  const floor = -4.8
  wall(0, -2.5, 10, 24, 4.5, 4, 0x475956)
  const pavement = tex(1024, (q, n) => {
    q.fillStyle = '#394548'
    q.fillRect(0, 0, n, n)
    for (let i = 0; i < 24000; i++) {
      q.fillStyle = i % 3 ? '#151b2229' : '#c3e3df22'
      q.fillRect(Math.random() * n, Math.random() * n, Math.random() * 12, 3)
    }
    for (let i = 0; i < 14; i++) {
      q.fillStyle = '#7896a030'
      q.beginPath()
      q.ellipse(
        Math.random() * n,
        Math.random() * n,
        30 + Math.random() * 130,
        15 + Math.random() * 50,
        -0.3,
        0,
        7,
      )
      q.fill()
    }
  })
  pavement.wrapT = T.RepeatWrapping
  pavement.repeat.y = 3
  B(
    group,
    new T.MeshStandardMaterial({ map: pavement, roughness: 0.63 }),
    0,
    -4.97,
    28,
    9,
    0.34,
    16.2,
  )
  B(group, 0x857665, 0, -4.97, 39.5, 9, 0.34, 7.1)
  for (let j = 0; j < 8; j++)
    B(group, 0x504841, 0, -4.793, 36 + j, 8, 0.008, 0.021)
  for (let s of [-1, 1]) {
    B(group, 0x717476, s * 3.79, floor, 28, 1, 0.24, 16)
    for (let j = 0; j < 4; j++) {
      const z = 22 + 4 * j,
        side = g(group, s * 4.18, floor, z)
      side.rotation.y = (s * PI) / 2
      const plaster = [0xb18357, 0x657d76, 0x944f36, 0xb9ac8c][
        s > 0 ? j : 3 - j
      ]
      wall(s * 5.48, 1.14, z, 2.58, 12, 3.98, plaster)
      B(side, black, 0, 1.56, -0.06, 3.29, 3.12, 0.096)
      for (let k = 0; k < 12; k++)
        B(
          side,
          j % 2 ? 0x315358 : 0x674a39,
          0,
          0.17 + 0.242 * k,
          -0.14,
          3.04,
          0.21,
          0.095,
        )
      for (let k = 0; k < 9; k++)
        B(
          side,
          k % 2 ? 0xd4bf8a : j % 2 ? 0xa93d28 : 0x1c635c,
          -1.6 + k * 0.4,
          3.14,
          -0.61,
          0.405,
          0.09,
          1.31,
        ).rotation.x = -0.285
      for (let h of [4.9, 8.42]) {
        B(side, iron, 0, h, 0, 2.33, 2.26, 0.2)
        for (let k of [-1, 1])
          B(
            side,
            s + j + h > 8 ? warm : 0x2a4149,
            k * 0.53,
            h,
            -0.119,
            0.976,
            1.94,
            0.045,
          )
        B(side, plaster, 0, h - 1.14, -0.48, 3.64, 0.182, 1.17)
        for (let k = -4; k < 5; k++)
          B(side, iron, k * 0.38, h - 0.6, -1, 0.036, 0.98, 0.036)
        B(side, iron, 0, h - 0.12, -1, 3.56, 0.057, 0.055)
      }
      const tag = sign(
        side,
        ['HỚT TÓC', 'CÀ PHÊ', 'CƠM TẤM', 'SỬA XE'][j],
        0,
        2.54,
        -0.246,
        2.26,
        0.54,
        j % 2 ? '#7f3023' : '#1a474a',
      )
      tag.rotation.z = 0
      Y(side, iron, 1.73, 3, -0.18, 0.084, 6, 0.084)
      if (j % 2 === 0) {
        E(side, warm, 1.21, 2.38, -0.92, 0.223, 0.32, 0.223)
        Y(side, brass, 1.21, 2.74, -0.92, 0.069, 0.37, 0.069)
      }
    }
    wall(3.12 * s, -2.21, 36, 2.66, 5.27, 0.36, 0x22605a)
    B(group, mint, 1.818 * s, -3.186, 35.781, 0.052, 3.14, 0.068)
    wall(s * 4.17, -2.36, 39.5, 0.36, 5.44, 7.05, 0x766954)
    wall(3.49 * s, -3.54, 39.9, 0.937, 2.53, 5.7, iron)
    for (let j = 0; j < 4; j++) {
      B(group, brass, s * 3.37, floor + 0.28 + j * 0.55, 39.92, 1, 0.069, 5.73)
      for (let k = 0; k < 12; k++)
        B(
          group,
          [0xb25239, 0xe8b962, 0x4d9290, 0xecdbb5][(j + k) % 4],
          s * 3.017,
          floor + 0.49 + j * 0.55,
          37.44 + k * 0.45,
          0.23,
          0.388,
          0.303,
        )
    }
  }
  for (let j = 0; j < 6; j++) {
    let z = 21 + 2.55 * j
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(-4.3, 0.35, z),
      new T.Vector3(0, -1.82, z + 0.53),
      new T.Vector3(4.3, 0.13, z + 0.86),
    )
    mesh(group, new T.TubeGeometry(path, 14, 0.018, 4), black, 0, 0, 0)
    for (let i = 1; i < 8; i++) {
      const p = path.getPoint(i / 8)
      E(
        group,
        i % 3 ? warm : orange,
        p.x,
        p.y - 0.093,
        p.z,
        0.066,
        0.093,
        0.066,
      )
    }
  }
  for (const side of [-1, 1]) wall(side * 3.15, -2.4, 43, 2.4, 5, 0.4, 0x385150)
  B(group, 0x385150, 0, -0.99, 43, 4, 1.88, 0.42)
  sign(group, 'BẾN ĐÈN  ↑', 0, -1.45, 42.76, 3.3, 0.72)
  walls.push(
    new T.Box3(
      new T.Vector3(-1.06, -4.8, 78.96),
      new T.Vector3(1.06, -2.34, 80.22),
    ),
  )
  const dock = harbor(scene, sign, gpu)
  B(group, 0x275248, 0, -0.18, 36, 8.73, 2.58, 0.46)
  sign(group, 'TẠP HÓA  •  CÔ BA', 0, -0.887, 35.735, 7.31, 1.04, '#8e3321')

  for (let j = 0; j < 3; j++)
    B(group, light, 0, -0.64, 37 + j * 2, 3.36, 0.092, 0.126)
  B(group, iron, 0, -0.44, 39.58, 8.67, 0.25, 7.58)
  const lamp = new T.PointLight(0xffce87, 19, 9)
  lamp.position.set(0.2, -1.9, 39)
  group.add(lamp)
  const chest = g(group, base.x, 0, base.z)
  B(chest, 0x234941, 0, 0.34, 0, 1.51, 0.68, 0.9)
  B(chest, iron, 0, 0.702, 0, 1.56, 0.144, 0.94)
  for (let s of [-1, 1]) B(chest, mint, 0.51 * s, 0.411, 0, 0.071, 0.738, 0.97)
  sign(chest, 'KHO', 0, 0.377, -0.46, 0.6, 0.24)
  const reverse = sign(chest, 'KHO', 0, 0.377, 0.46, 0.6, 0.24)
  reverse.rotation.y = 0
  const loot = items.map((v, i) => {
    const obj = g(scene, v.x, floor, v.z)
    const mat = lit(v.color)
    if (i === 0) {
      Y(obj, mat, 0, 0.36, 0, 0.296, 0.64, 0.296)
      Y(obj, light, 0, 0.711, 0, 0.13, 0.112, 0.13)
    } else if (i === 1) {
      Y(obj, mat, 0, 0.241, 0, 0.46, 0.471, 0.46)
      Y(obj, iron, 0, 0.49, 0, 0.474, 0.037, 0.474)
    } else if (i === 3) {
      B(obj, iron, 0, 0.253, 0, 0.56, 0.49, 0.32)
      for (const s of [-1, 1]) {
        Y(obj, brass, s * 0.144, 0.536, 0, 0.08, 0.08, 0.08)
        B(obj, mat, 0, 0.233, s * 0.166, 0.46, 0.18, 0.023)
      }
      sign(obj, '12 V', 0, 0.24, -0.183, 0.39, 0.16)
    } else {
      B(obj, mat, 0, 0.3, 0, 0.75, 0.525, 0.377)
      for (let s of [-1, 1]) {
        B(obj, light, 0, 0.3, s * 0.198, 0.257, 0.072, 0.029)
        B(obj, light, 0, 0.3, s * 0.198, 0.072, 0.256, 0.029)
      }
    }
    const ring = mesh(
      obj,
      new T.RingGeometry(0.49, 0.523, 28),
      mat,
      0,
      0.022,
      0,
    )
    ring.rotation.x = -PI / 2
    const mark = mesh(obj, new T.OctahedronGeometry(0.124), mat, 0, 1, 0)
    return { obj, mark, v }
  })
  group.userData.fixed = true
  if (gpu) batchStatic(group, [door, ...loot.map((l) => l.obj)])
  return {
    walls,
    update(t) {
      dock(t, route.state)
      scene.userData.unlocked = route.state.open + ':' + route.state.signal
      door.visible = !route.state.open
      const available = route.available()
      for (let { obj, mark, v } of loot) {
        obj.visible = available.includes(v)
        mark.rotation.y = t * 2
        mark.position.y = 1.19 + 0.11 * Math.sin(t * 3)
      }
    },
  }
}
