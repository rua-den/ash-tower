import * as T from '../../vendor/three/three.js'
import { g, B, Y, E, lit, tex, mesh, iron, brass } from '../core/geometry.js'
import { batchStatic } from '../render/batch.js'

export function harbor(scene, sign, gpu) {
  const dock = g(scene, 0, -4.8, 0)
  dock.userData.fixed = true
  const wood = 0x593932,
    rust = 0x973c27,
    teal = 0x1c5556,
    amber = lit(0xffac46),
    cream = lit(0xffedb8),
    red = lit(0xe94b28),
    mint = lit(0x59e9cf)
  const water = tex(1024, (q, n) => {
    const grad = q.createLinearGradient(0, 0, 0, n)
    grad.addColorStop(0, '#355764')
    grad.addColorStop(0.5, '#103344')
    grad.addColorStop(1, '#21313e')
    q.fillStyle = grad
    q.fillRect(0, 0, n, n)
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * n,
        y = Math.random() * n
      q.fillStyle = i % 3 ? '#b9d3cb20' : '#0b152c70'
      q.fillRect(x, y, 1 + Math.random() * 24, 0.4 + Math.random() * 1.8)
    }
    for (let x = 20; x < 1024; x += 39) {
      const y = Math.random() * 280 + 300
      for (let j = 0; j < 95; j++) {
        q.fillStyle = x % 2 ? '#ffb64d64' : '#8cfff947'
        q.fillRect(
          x + Math.random() * 17,
          y + Math.random() * 320,
          Math.random() * 12,
          1.2,
        )
      }
    }
  })
  const surface = mesh(
    dock,
    new T.PlaneGeometry(116, 76),
    new T.MeshBasicMaterial({ map: water }),
    0,
    -0.73,
    66,
  )
  surface.rotation.x = -Math.PI / 2
  const boards = tex(1024, (q, n) => {
    for (let j = 0; j < 32; j++) {
      q.fillStyle = ['#664c43', '#795849', '#785344', '#694e40'][j % 4]
      q.fillRect(0, j * 32, n, 32)
      q.fillStyle = '#392d2c'
      q.fillRect(0, j * 32, n, 2)
      for (let k = 0; k < 90; k++) {
        q.fillStyle = k % 2 ? '#fff2cc13' : '#120d1522'
        q.fillRect(
          Math.random() * n,
          j * 32 + Math.random() * 31,
          Math.random() * 140,
          1.4,
        )
      }
      for (let x = 40; x < n; x += 180) {
        q.fillStyle = '#211f1d'
        q.fillRect(x, j * 32 + 7, 4, 4)
        q.fillRect(x, j * 32 + 23, 4, 4)
      }
    }
    for (const x of [22, 1002]) {
      for (const y of [80, 540, 982]) {
        const glow = q.createRadialGradient(x, y, 8, x, y, 295)
        glow.addColorStop(0, '#ffb55380')
        glow.addColorStop(1, '#73392600')
        q.fillStyle = glow
        q.fillRect(0, 0, n, n)
      }
    }
  })
  const plank = new T.MeshStandardMaterial({ map: boards, roughness: 0.86 })
  function deck(z, width, len) {
    B(dock, plank, 0, -0.19, z, width, 0.38, len)
    for (const s of [-1, 1]) {
      const x = (width / 2 - 0.12) * s
      B(dock, wood, x, 0.066, z, 0.22, 0.145, len)
      B(dock, wood, x, 0.84, z, 0.092, 0.09, len)
      for (let j = 0; j <= len; j += 2) {
        const at = z - len / 2 + j
        Y(dock, wood, x, -0.23, at, 0.19, 2.44, 0.19)
        Y(dock, brass, x, 0.89, at, 0.23, 0.12, 0.23)
        if (j % 4 === 0) Y(dock, amber, x, 1.02, at, 0.13, 0.16, 0.13)
      }
    }
  }
  deck(51, 16, 16)
  deck(63.5, 4.4, 9)
  deck(74.5, 12, 13)
  for (const s of [-1, 1]) {
    for (const z of [59, 68]) {
      B(dock, wood, 5 * s, 0.45, z, 5.6, 0.89, 0.21)
      B(dock, brass, 5 * s, 0.93, z, 5.6, 0.08, 0.25)
    }
    for (const z of [48, 56, 69, 78]) {
      const x = (z < 59 ? 7.91 : 5.9) * s
      Y(dock, wood, x, 2.16, z, 0.19, 4.44, 0.19)
      B(dock, brass, x, 4.24, z, 0.28, 0.14, 0.29)
    }
    // Riverfront shop houses, balconies and illuminated window rows.
    for (let j = 0; j < 14; j++) {
      const x = (17 + Math.cos(j * 2) * 2) * s,
        z = 38 + j * 4.4,
        h = 3.6 + ((j * 7) % 5) * 1.38
      B(
        dock,
        [0x37555c, 0x744337, 0x476464][j % 3],
        x,
        h * 0.5 - 0.65,
        z,
        5,
        h,
        4.2,
      )
      B(dock, iron, x, h - 0.55, z, 5.7, 0.23, 4.55)
      for (let k = 0; k < 3; k++)
        B(
          dock,
          (j + k) % 4 ? amber : teal,
          x - 2.54 * s,
          h - 1.78,
          z + (k - 1) * 1.16,
          0.09,
          1.23,
          0.8,
        )
      B(dock, wood, x - 2.8 * s, h - 2.54, z, 1, 0.19, 4.3)
    }
    for (let j = 0; j < 3; j++) {
      const boat = g(dock, s * (10.2 + (j % 2)), -0.5, 49 + j * 12 + s * 2)
      boat.rotation.y = s * (0.12 + j * 0.076)
      B(boat, teal, 0, 0.07, 0, 2.05, 0.6, 6.6)
      B(boat, rust, 0, 0.39, 0, 2.16, 0.16, 6.77)
      for (let k of [-1, 1]) {
        B(boat, wood, 0.85 * k, 1, 0, 0.093, 1.41, 2.5)
        B(boat, amber, 0.91 * k, 1, 0, 0.06, 0.38, 1.89)
      }
      B(boat, 0xbf7243, 0, 1.76, 0, 2.48, 0.14, 3.1)
      Y(boat, iron, 0, 1.26, 2.17, 0.07, 2.62, 0.07)
      E(boat, red, 0, 2.51, 2.17, 0.31, 0.41, 0.31)
    }
  }
  function garland(z, width) {
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(-width, 4.25, z),
      new T.Vector3(0, 2.2, z + 0.25),
      new T.Vector3(width, 4.25, z),
    )
    mesh(dock, new T.TubeGeometry(curve, 22, 0.024, 4), iron, 0, 0, 0)
    for (let i = 1; i < 14; i++) {
      const { x, y, z: at } = curve.getPoint(i / 14)
      E(dock, i % 2 ? red : amber, x, y - 0.24, at, 0.19, 0.255, 0.19)
      Y(dock, cream, x, y - 0.49, at, 0.135, 0.061, 0.135)
      B(dock, rust, x, y - 0.62, at, 0.034, 0.214, 0.034)
    }
  }
  garland(48, 7.9)
  garland(53, 7.9)
  garland(69, 5.9)
  // Gateway frames the signal house across the water.
  for (let s of [-1, 1]) {
    Y(dock, rust, 2.14 * s, 2.1, 59, 0.31, 4.4, 0.31)
    for (const y of [0.26, 3.48, 4.22])
      Y(dock, brass, 2.14 * s, y, 59, 0.43, 0.18, 0.43)
    B(dock, teal, 1.63 * s, 3.5, 59, 3.64, 0.22, 1.52).rotation.z = s * 0.14
    B(dock, amber, 1.63 * s, 3.46, 58.22, 3.64, 0.046, 0.043).rotation.z =
      s * 0.14
  }
  B(dock, wood, 0, 3.3, 59, 5.8, 0.38, 0.42)
  sign(dock, 'BẾN ĐÈN', 0, 3.19, 58.68, 2.7, 0.75, '#164345')
  B(dock, wood, 0, 0.53, 81, 12, 1.07, 0.3)
  for (let j = -5; j <= 5; j++) {
    const h = 6 + (((j + 6) * 11) % 7) * 2.3
    B(dock, 0x203844, j * 5.6, h / 2 - 1, 97, 5.5, h, 4)
    for (let k = 0; k < 4; k++)
      B(
        dock,
        (j + k) % 3 ? amber : mint,
        j * 5.6,
        h - 2.4 - k * 1.25,
        94.93,
        3.6,
        0.24,
        0.12,
      )
  }
  for (let s of [-1, 1]) {
    B(dock, rust, 3.2 * s, 2.25, 80.8, 0.41, 4.5, 0.41)
    B(dock, teal, 2 * s, 4.65, 80.8, 4.4, 0.39, 4).rotation.z = s * 0.14
    B(dock, brass, 2 * s, 4.55, 78.75, 4.4, 0.1, 0.12).rotation.z = s * 0.14
    E(dock, red, 2.3 * s, 3.55, 79, 0.41, 0.6, 0.41)
  }
  sign(dock, 'TRẠM TÍN HIỆU', 0, 3.76, 78.85, 3.65, 0.68, '#843320')
  B(dock, iron, 0, 0.57, 79.56, 1.58, 1.15, 0.91)
  B(dock, brass, 0, 1.16, 79.56, 1.81, 0.14, 1.08)
  Y(dock, iron, 0, 2.4, 80.45, 0.19, 4.8, 0.19)
  for (const s of [-1, 1]) {
    for (const z of [46, 58]) {
      for (let k = 0; k < 3; k++) {
        const crate = g(
          dock,
          s * (8.48 + (k % 2) * 1.08),
          0.47 + (k === 2 ? 0.99 : 0),
          z,
        )
        B(crate, wood, 0, 0, 0, 1, 0.96, 1)
        for (const y of [-0.37, 0.37])
          B(crate, brass, 0, y, 0, 1.035, 0.063, 1.035)
        B(crate, teal, 0, 0, -0.513, 0.77, 0.62, 0.025)
      }
    }
    B(dock, teal, 1.94 * s, 1.8, 80.89, 2.48, 3.6, 0.31)
    for (let k = 0; k < 5; k++)
      B(dock, amber, s * (1.04 + 0.44 * k), 2.12, 80.71, 0.35, 1.5, 0.04)
    B(dock, wood, 1.94 * s, 2.12, 80.65, 2.44, 0.092, 0.077)
  }
  const beacon = g(scene, 0, -4.8, 79.56)
  const bulb = E(beacon, red, 0, 1.72, 0, 0.34, 0.5, 0.34)
  const lamp = B(beacon, red, 0, 0.69, -0.47, 1.12, 0.22, 0.045)
  const light = new T.PointLight(0xff7134, 6, 7)
  light.position.set(0, 2, -0.8)
  beacon.add(light)
  const rays = g(beacon, 0, 5.46, 0.96)
  for (const s of [-1, 1]) B(rays, mint, s * 3.5, 0, 0, 7, 0.095, 0.19)
  if (gpu) batchStatic(dock)
  return (t, state) => {
    dock.visible = beacon.visible = state.open
    rays.visible = state.signal
    rays.rotation.y = t * 1.4
    bulb.material = lamp.material = state.signal ? mint : red
    bulb.scale.y = 0.51 + 0.055 * Math.sin(5 * t)
    light.color.setHex(state.signal ? 0x4cfac7 : 0xff7134)
  }
}
