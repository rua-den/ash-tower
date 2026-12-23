import * as T from '../../vendor/three/three.js'
import {
  mesh,
  g,
  B,
  E,
  Y,
  brass,
  black,
  iron,
  orange,
  gold,
  red,
} from '../core/geometry.js'
const { sin, cos, PI } = Math
const atlas = new T.TextureLoader().load('assets/actors/materials.png')
atlas.colorSpace = T.SRGBColorSpace
atlas.anisotropy = 4
function fabric(panel, color = 0xffffff) {
  const mat = new T.MeshStandardMaterial({
    color,
    map: atlas,
    roughness: 0.97,
    side: T.DoubleSide,
  })
  mat.userData.panel = panel
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
 vMapUv = vMapUv * 0.466 + vec2(${(panel % 2) * 0.5 + 0.017},${panel < 2 ? 0.517 : 0.017});`,
    )
  }
  mat.customProgramCacheKey = () => String(panel)
  return mat
}
const denim = fabric(0),
  leather = fabric(1),
  silk = fabric(2),
  char = fabric(3),
  dark = fabric(0, 0x938c89)
const coal = 0x161d25,
  steel = 0x50616b,
  trim = 0xd9954b
// Horizontal cross sections form shaped garments, staggered folds and asymmetric silhouettes.
function form(parent, mat, rows, n = 12, fold = 0.027, square = 1) {
  const points = [],
    uv = [],
    idx = []
  for (let j = 0; j < rows.length; j++) {
    const [y, w, d, z = 0, x = 0] = rows[j]
    for (let i = 0; i <= n; i++) {
      const a = (2 * PI * i) / n,
        k = 1 + fold * (sin(5 * a + j * 0.6) + 0.4 * sin(3 * a - j * 0.5))
      const shape = (v) => Math.sign(v) * Math.abs(v) ** square
      points.push(x + shape(sin(a)) * w * k, y, z - shape(cos(a)) * d * k)
      uv.push(i / n, j / (rows.length - 1))
      const v = j * (n + 1) + i
      if (j && i) idx.push(v - n - 2, v - 1, v, v - n - 2, v, v - n - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(parent, geo, mat, 0, 0, 0)
}
function cord(parent, c, r, ...points) {
  const line = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  return mesh(
    parent,
    new T.TubeGeometry(line, Math.max(4, points.length * 2), r, 5),
    c,
    0,
    0,
    0,
  )
}
function spike(p, c, start, end, r) {
  const a = new T.Vector3(...start),
    b = new T.Vector3(...end),
    mid = a.clone().lerp(b, 0.5)
  const v = b.sub(a)
  const o = mesh(p, new T.ConeGeometry(r, v.length(), 6), c, ...mid.toArray())
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return o
}
function pack(ch) {
  const bag = g(ch, -0.02, 0.278, 0.196)
  bag.rotation.z = 0.053
  form(
    bag,
    leather,
    [
      [-0.213, 0.12, 0.055],
      [-0.198, 0.182, 0.086],
      [-0.13, 0.201, 0.107],
      [0.094, 0.188, 0.098],
      [0.171, 0.18, 0.08],
      [0.202, 0.129, 0.034],
      [0.208, 0, 0],
    ],
    16,
    0.021,
    0.48,
  )
  form(
    bag,
    leather,
    [
      [0.005, 0.174, 0.044, 0.082],
      [0.022, 0.197, 0.05, 0.082],
      [0.142, 0.197, 0.057, 0.056],
      [0.181, 0.178, 0.052, 0.04],
    ],
    16,
    0,
    0.48,
  )
  cord(
    bag,
    0x352822,
    0.009,
    [-0.179, 0.028, 0.108],
    [0, 0.004, 0.135],
    [0.179, 0.028, 0.108],
  )
  cord(bag, 0x654733, 0.015, [-0.08, 0.17, 0], [0, 0.235, 0], [0.08, 0.17, 0])
  for (const s of [-1, 1]) {
    cord(
      ch,
      0x433630,
      0.033,
      [s * 0.14, 0.065, 0.18],
      [s * 0.21, 0.48, 0.136],
      [s * 0.19, 0.544, 0],
      [s * 0.163, 0.4, -0.146],
      [s * 0.23, 0.13, -0.054],
    )
    B(bag, 0x291f1a, s * 0.119, 0.041, 0.138, 0.04, 0.265, 0.018)
    B(bag, brass, s * 0.119, -0.014, 0.15, 0.055, 0.052, 0.014)
    B(bag, 0x362b26, s * 0.119, -0.013, 0.16, 0.034, 0.028, 0.008)
    for (let i = 0; i < 3; i++)
      B(bag, trim, s * 0.12, 0.044 + i * 0.022, 0.149, 0.006, 0.007, 0.004)
  }
  B(bag, 0x2b2923, 0, 0.085, 0.145, 0.125, 0.078, 0.012)
  for (const s of [-1, 1])
    B(bag, trim, s * 0.013, 0.087, 0.155, 0.011, 0.053, 0.005).rotation.z =
      s * 0.57
  Y(bag, 0x667c70, -0.216, -0.069, 0.014, 0.078, 0.198, 0.078)
  Y(bag, brass, -0.216, 0.045, 0.014, 0.059, 0.032, 0.059)
  return bag
}
export function wardrobe(a) {
  const { ch, head, legs, arms, z } = a
  const skin = z ? 0x766c60 : 0xc38b67,
    cloth = z ? (z % 2 ? 0x53443a : 0x354444) : denim
  const width = z ? 1.1 : 1
  form(
    ch,
    cloth,
    [
      [-0.105, 0.225, 0.153],
      [0.004, 0.21, 0.132],
      [0.06, 0.193, 0.133],
      [0.085, 0.207, 0.146],
      [0.109, 0.19, 0.136],
      [0.23, 0.213, 0.149],
      [0.36, 0.243 * width, 0.173],
      [0.443, 0.268 * width, 0.15],
      [0.483, 0.238, 0.133],
      [0.53, 0.114, 0.101],
    ],
    16,
    0.043,
  )
  Y(ch, 0x372a20, 0, 0.014, 0, 0.455, 0.073, 0.339)
  B(ch, brass, 0, 0.012, -0.175, 0.087, 0.054, 0.012)
  Y(ch, skin, 0, 0.577, 0, 0.147, 0.19, 0.132)
  form(
    head,
    z ? char : skin,
    [
      [-0.095, 0.039, 0.052, -0.051],
      [-0.069, 0.077, 0.091, -0.024],
      [-0.02, 0.103, 0.103, -0.012],
      [0.059, 0.113, 0.112],
      [0.126, 0.11, 0.108],
      [0.172, 0.086, 0.082],
      [0.196, 0.003, 0.002],
    ],
    14,
    0.007,
  )
  for (const [i, s] of [-1, 1].entries()) {
    const { thigh, knee, foot } = legs[i],
      { arm, el, hand } = arms[i]
    const pants = z ? 0x292b30 : dark
    form(
      thigh,
      pants,
      [
        [-0.47, 0.078, 0.09],
        [-0.38, 0.089, 0.1],
        [-0.33, 0.102, 0.109],
        [-0.304, 0.094, 0.104],
        [-0.28, 0.108, 0.112],
        [-0.139, 0.111, 0.128],
        [-0.055, 0.117, 0.117],
        [0.025, 0.09, 0.08],
      ],
      10,
      0.04,
    )
    Y(thigh, coal, 0, -0.265, 0, 0.23, 0.044, 0.245)
    if (!z) {
      B(thigh, 0x354048, s * 0.102, -0.18, 0, 0.055, 0.125, 0.161)
      B(thigh, iron, s * 0.132, -0.14, 0, 0.019, 0.058, 0.166)
    }
    form(
      knee,
      pants,
      [
        [-0.373, 0.064, 0.075],
        [-0.237, 0.078, 0.082, 0.016],
        [-0.159, 0.093, 0.101, 0.014],
        [-0.083, 0.084, 0.09],
        [0.019, 0.085, 0.097],
        [0.062, 0.072, 0.08],
      ],
      10,
    )
    E(knee, iron, 0, -0.026, -0.086, 0.074, 0.09, 0.031)
    form(
      knee,
      z ? coal : leather,
      [
        [-0.423, 0.077, 0.081],
        [-0.295, 0.081, 0.092],
        [-0.252, 0.088, 0.093],
      ],
      10,
    )
    for (let j = 0; j < 2; j++)
      Y(knee, coal, 0, -0.286 - j * 0.072, 0, 0.177, 0.028, 0.192)
    form(
      foot,
      0x292622,
      [
        [-0.075, 0.089, 0.156, -0.047],
        [-0.009, 0.089, 0.15, -0.048],
        [0.04, 0.074, 0.112, -0.026],
        [0.071, 0.063, 0.064],
      ],
      12,
      0.01,
      0.56,
    )
    B(foot, black, 0, -0.07, -0.047, 0.167, 0.024, 0.286)
    form(
      arm,
      cloth,
      [
        [-0.314, 0.076, 0.081],
        [-0.236, 0.092, 0.101],
        [-0.2, 0.082, 0.094],
        [-0.136, 0.098, 0.106],
        [-0.035, 0.108, 0.118],
        [0.047, 0.088, 0.095],
        [0.083, 0.039, 0.04],
        [0.089, 0, 0],
      ],
      12,
      0.037,
    )
    Y(arm, z ? coal : 0x47575d, 0, -0.227, 0, 0.195, 0.069, 0.208)
    form(
      el,
      z ? char : skin,
      [
        [-0.306, 0.043, 0.05],
        [-0.17, 0.054, 0.062],
        [-0.09, 0.077, 0.078],
        [0.019, 0.068, 0.071],
      ],
      10,
    )
    Y(el, coal, 0, -0.209, 0, 0.133, 0.149, 0.145)
    for (let k = 0; k < 3; k++)
      Y(
        el,
        z ? 0x57362a : 0x775033,
        0,
        -0.16 - k * 0.046,
        0,
        0.146,
        0.022,
        0.153,
      ).rotation.z = s * 0.12
    E(hand, z ? char : black, 0, -0.027, 0, 0.056, 0.084, 0.065)
    for (let j = -1; j < 3; j++)
      spike(
        hand,
        z ? 0xcab596 : coal,
        [0, -0.046, j * 0.024 - 0.012],
        [s * 0.008, z ? -0.212 : -0.108, j * 0.035 - 0.024],
        0.018,
      )
    E(head, skin, s * 0.109, 0.012, 0, 0.02, 0.037, 0.019)
    E(head, black, s * 0.046, 0.025, -0.102, 0.034, 0.01, 0.008).rotation.z =
      s * 0.18
    if (!z) {
      E(
        head,
        0x271f20,
        s * 0.047,
        0.045,
        -0.102,
        0.035,
        0.005,
        0.007,
      ).rotation.z = s * 0.21
    }
    E(head, z ? red : 0xe0be8c, s * 0.046, 0.024, -0.109, 0.021, 0.005, 0.004)
    if (!z) E(head, black, s * 0.046, 0.024, -0.113, 0.007, 0.006, 0.003)
    if (z) {
      for (let j = 0; j < (i ? 3 : 6); j++) {
        const y = 0.45 - j * 0.057
        spike(
          ch,
          j % 2 ? char : 0x332a31,
          [0.18 * s, y, 0.037],
          [
            s * (0.38 + 0.075 * sin(j * 2 + z)),
            y + 0.32 - 0.042 * j,
            0.17 + j * 0.028,
          ],
          0.089 - j * 0.005,
        )
        spike(
          ch,
          red,
          [0.218 * s, y - 0.025, -0.049],
          [s * 0.327, y + 0.095, 0.012],
          0.034,
        )
      }
      for (let j = 0; j < 4; j++)
        cord(
          ch,
          0x8d7963,
          0.014,
          [0.019 * s, 0.23 + j * 0.05, -0.182],
          [s * 0.159, 0.269 + j * 0.05, -0.146],
          [s * 0.23, 0.26 + j * 0.045, -0.035],
        )
    }
  }
  if (z) {
    a.root.scale.setScalar([1, 1.08, 0.98, 1.16, 1.035][z])
    if (z === 3) {
      for (let s of [-1, 1]) {
        E(arms[s > 0 ? 1 : 0].arm, char, 0.032 * s, 0, 0, 0.179, 0.186, 0.19)
        spike(
          head,
          0xb69562,
          [s * 0.088, 0.093, 0.012],
          [s * 0.219, 0.304, -0.035],
          0.053,
        )
      }
    }
    if (z === 2 || z === 4) {
      for (let i = 0; i < 5; i++)
        spike(
          ch,
          i % 2 ? 0x382633 : char,
          [0, 0.42 - i * 0.11, 0.115],
          [0.079 * sin(i), 0.79 - i * 0.142, 0.45],
          0.093,
        )
      for (let s of [-1, 1])
        spike(
          arms[s > 0 ? 1 : 0].el,
          char,
          [s * 0.04, -0.1, 0.017],
          [s * 0.19, -0.468, -0.174],
          0.065,
        )
    }
    E(ch, char, 0, 0.345, -0.151, 0.105, 0.15, 0.051)
    E(ch, red, 0, 0.352, -0.207, 0.038, 0.075, 0.012)
    E(ch, gold, 0, 0.352, -0.22, 0.015, 0.041, 0.009)
    E(head, black, 0, -0.047, -0.119, 0.065, 0.053, 0.018)
    for (let i = -2; i <= 2; i++)
      spike(
        head,
        0xd4bf92,
        [i * 0.022, -0.014, -0.137],
        [i * 0.022, -0.047 - (i % 2) * 0.016, -0.141],
        0.009,
      )
    for (let i = -2; i < 3; i++)
      spike(
        head,
        char,
        [i * 0.035, 0.105, 0],
        [0.08 * i, 0.232 + 0.104 * cos(i + z), 0.115],
        0.063,
      )
    return
  }
  E(head, skin, 0, -0.006, -0.11, 0.017, 0.023, 0.019)
  E(head, 0x6a3930, 0, -0.045, -0.116, 0.032, 0.004, 0.004)
  // Overlapping swept locks, with a tapered nape and asymmetric fringe.
  E(head, black, 0, 0.117, 0.017, 0.144, 0.131, 0.144)
  E(head, black, 0, 0.065, 0.078, 0.126, 0.121, 0.083)
  for (let i = 0; i < 25; i++) {
    const b = (i * 2 * PI) / 25,
      x = sin(b),
      v = cos(b),
      front = v > 0.25
    const o = g(head, 0, 0.11, 0)
    o.rotation.y = -b
    form(
      o,
      i % 4 ? 0x191920 : 0x32272a,
      [
        [
          front ? -0.047 + 0.027 * x : -0.143 + 0.033 * sin(i * 3),
          0.002,
          0.003,
          -0.137,
          0.043,
        ],
        [-0.022, 0.045, 0.024, -0.135, 0.021],
        [0.055, 0.056, 0.044, -0.095],
        [0.116, 0.034, 0.044, -0.056, -0.018],
        [0.137 + 0.014 * cos(i), 0, 0, 0, -0.046],
      ],
      6,
      0,
    )
  }
  for (let i = -3; i <= 3; i++)
    spike(
      head,
      0x191921,
      [i * 0.025, 0.169, 0.023],
      [0.092 + i * 0.031, 0.259 + cos(i) * 0.023, 0.082],
      0.042,
    )
  for (let j = 0; j < 3; j++)
    form(
      ch,
      silk,
      [
        [0.496 + j * 0.039, 0.181, 0.151],
        [0.53 + j * 0.039, 0.21 - j * 0.014, 0.175],
        [0.573 + j * 0.039, 0.183 - j * 0.014, 0.159],
      ],
      16,
      0.043,
    ).rotation.z = (j - 1) * 0.137
  E(ch, silk, 0.13, 0.559, 0.106, 0.085, 0.069, 0.081)
  a.bag = pack(ch)
  equipment(a)
}
export function equipment(a) {
  const { ch, sword } = a
  // Paired cloth strips, joined at the collar. Taper, twist and curl continuously.
  a.streamers = []
  for (let j = 0; j < 2; j++) {
    const geo = new T.PlaneGeometry(1, 1, 22, 1),
      o = mesh(
        ch,
        geo,
        silk,
        a.animate ? 0.071 : 0.129,
        a.animate ? 0.492 : 0.56,
        a.animate ? 0.085 : 0.151,
      )
    o.frustumCulled = false
    a.streamers.push(o)
  }
  // Grip centre sits inside the curled fingers. The guard clears the
  // index knuckle by a finger width, leaving a longer tail below the fist.
  Y(sword, black, 0, -0.052, 0, 0.038, 0.264, 0.038)
  Y(sword, brass, 0, -0.185, 0, 0.057, 0.024, 0.057)
  Y(sword, black, 0, -0.206, 0, 0.043, 0.018, 0.043)
  Y(sword, brass, 0, 0.119, 0, 0.041, 0.085, 0.041)
  for (let j = 0; j < 9; j++)
    Y(sword, brass, 0, -0.162 + j * 0.027, 0, 0.04, 0.004, 0.04)
  B(sword, brass, 0, 0.084, 0, 0.229, 0.025, 0.063)
  for (const s of [-1, 1])
    spike(sword, trim, [s * 0.066, 0.085, 0], [s * 0.14, 0.158, 0], 0.026)
  form(
    sword,
    steel,
    [
      [0.168, 0.058, 0.027],
      [0.263, 0.047, 0.026],
      [1.227, 0.035, 0.021, 0.018],
      [1.364, 0, 0, 0.037, 0.028],
    ],
    4,
    0,
  )
  spike(sword, gold, [0.048, 0.215, 0], [0.031, 1.355, 0.034], 0.011)
  B(sword, orange, 0, 0.379, 0.029, 0.011, 0.384, 0.008)
}
export function windCloth(a, t, speed) {
  if (a.bag) {
    a.bag.rotation.z = 0.043 + 0.022 * sin(a.phase) * Math.min(1, speed)
    a.bag.position.y = 0.281 + 0.006 * cos(a.phase * 2) * Math.min(1, speed)
  }
  a.streamers.forEach((obj, j) => {
    if (a.animate) {
      const show = T.MathUtils.smoothstep(speed, 0, 2.6)
      obj.visible = show > 0.03
      obj.scale.setScalar(show)
    }
    const geom = obj.geometry,
      pos = geom.attributes.position,
      n = pos.count / 2
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        s = u * (j ? 0.81 : 1.11),
        wave = 5 * t - 7 * u + j * 1.1
      const width = (j ? 0.04 : 0.064) * (1 - u * 0.74)
      const x = s * (0.86 - 0.102 * Math.min(5.7, speed)),
        y =
          s *
          (0.135 - j * 0.21 + 0.12 * sin(wave) + 0.053 * sin(9 * u - t * 4)),
        z = s * (0.32 + speed * 0.126 + 0.11 * cos(wave)) + 0.075 * u
      for (let k = 0; k < 2; k++)
        pos.setXYZ(
          i + k * n,
          x,
          y + (1 - 2 * k) * width,
          z + (1 - 2 * k) * width * sin(wave) * 0.87,
        )
    }
    pos.needsUpdate = true
    geom.computeVertexNormals()
  })
}
