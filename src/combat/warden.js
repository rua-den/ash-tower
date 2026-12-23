import * as T from '../../vendor/three/three.js'
import { B, E, Y, brass, iron, orange, black, lit } from '../core/geometry.js'
export const maxHealth = 48
export function warden(a) {
  a.boss = true
  a.hp = maxHealth
  a.root.scale.setScalar(1.55)
  const glow = lit(0xff4623)
  for (const side of [-1, 1]) {
    const arm = a.arms[side > 0 ? 1 : 0].arm
    B(arm, iron, side * 0.04, -0.044, 0, 0.265, 0.24, 0.315).rotation.z =
      side * 0.17
    for (let i = 0; i < 3; i++)
      B(arm, orange, side * 0.046, -0.105 + i * 0.05, -0.166, 0.18, 0.015, 0.02)
    Y(arm, brass, side * 0.06, 0.119, 0.02, 0.075, 0.21, 0.075).rotation.z =
      -side * 0.34
    B(a.head, black, side * 0.064, 0.062, -0.119, 0.121, 0.117, 0.092)
    B(
      a.head,
      glow,
      side * 0.052,
      0.06,
      -0.169,
      0.083,
      0.017,
      0.018,
    ).rotation.z = side * 0.22
  }
  E(a.ch, iron, 0, 0.29, -0.07, 0.24, 0.26, 0.147)
  E(a.ch, glow, 0, 0.32, -0.222, 0.063, 0.087, 0.038)
  const ring = new T.Mesh(
    new T.RingGeometry(0.938, 1, 48),
    new T.MeshBasicMaterial({ color: 0xff5435, side: T.DoubleSide }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.04
  a.root.add(ring)
  a.warning = ring
  ring.visible = false
  return a
}
export function slam(a, l, d, hero, dodge, damage, perfect) {
  const rage = a.hp <= (a.cap || maxHealth) / 2
  if (a.wind > 0) {
    a.wind = Math.max(0, a.wind - d)
    if (!a.wind) {
      if (l < a.radius) {
        if (dodge > 0.12) perfect?.()
        else if (!dodge && !hero.stun && !(hero.lift > 0.8))
          damage(hero, rage ? 32 : 24, a)
      }
      a.cd = rage ? 1.05 : 1.65
    }
  } else if (l <= 2.6 && a.cd <= 0) {
    a.wind = rage ? 0.69 : 0.94
    a.radius = rage ? 3.8 : 3.15
    a.warning.scale.setScalar(a.radius / a.root.scale.x)
  } else if (l > 1.43) return rage ? 3.05 : 1.99
  return 0
}
