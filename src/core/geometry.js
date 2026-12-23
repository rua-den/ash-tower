import * as T from '../../vendor/three/three.js'
function add(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
const g = (p, ...a) => add(p, new T.Group(), ...a),
  mats = {},
  box = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 1),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 14),
  tip = new T.ConeGeometry(0.5, 1, 6)
function mesh(p, geo, c, x, y, z, w = 1, h = 1, d = 1) {
  let mat = c.isMaterial
    ? c
    : (mats[c] ??= new T.MeshStandardMaterial({ color: c, flatShading: true }))
  let o = add(p, new T.Mesh(geo, mat), x, y, z)
  o.scale.set(w, h, d)
  return o
}
const B = (p, ...a) => mesh(p, box, ...a),
  E = (p, ...a) => mesh(p, ball, ...a),
  Y = (p, ...a) => mesh(p, tube, ...a),
  lit = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
const orange = lit(0xff7624),
  gold = lit(0xffde91),
  red = lit(0xff3321),
  iron = 0x273338,
  black = 0x11161c,
  brass = 0xb17a41
function tex(size, fn) {
  let c = document.createElement('canvas')
  c.width = c.height = size
  fn(c.getContext('2d'), size)
  let t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
export {
  add,
  g,
  mesh,
  B,
  E,
  Y,
  lit,
  tip,
  orange,
  gold,
  red,
  iron,
  black,
  brass,
  tex,
}
