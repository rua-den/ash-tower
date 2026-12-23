import * as T from '../../vendor/three/three.js'
import { B, E, Y, lit, brass, black, iron } from '../core/geometry.js'
export const voltage = 64
export const arc = {
  id: 'arc',
  name: 'Lôi Tuyến',
  label: 'Phóng điện',
  delay: 0.56,
  range: 30,
  damage: 4,
  color: 0x66faff,
}
const glow = lit(arc.color)
export function conductor(a, root) {
  a.boss = true
  a.kind = 'conductor'
  a.hp = voltage
  a.home = a.p.clone()
  a.root.scale.setScalar(1.65)
  Y(a.head, black, 0, 0.18, 0, 0.42, 0.13, 0.42)
  B(a.head, brass, 0, 0.14, -0.128, 0.35, 0.028, 0.2)
  B(a.head, glow, 0, 0.064, -0.152, 0.255, 0.039, 0.042)
  for (const side of [-1, 1]) {
    const arm = a.arms[side > 0 ? 1 : 0].arm
    B(arm, iron, side * 0.05, -0.045, 0, 0.28, 0.25, 0.34).rotation.z =
      side * 0.25
    for (let i = 0; i < 4; i++)
      Y(
        arm,
        i % 2 ? brass : glow,
        side * 0.13,
        0.035 + i * 0.078,
        0.05,
        0.12,
        0.061,
        0.12,
      )
    B(a.ch, brass, side * 0.12, 0.31, -0.15, 0.036, 0.38, 0.05).rotation.z =
      -side * 0.42
  }
  E(a.ch, glow, 0, 0.285, -0.195, 0.085, 0.085, 0.045)
  const warning = new T.Group()
  const ring = new T.Mesh(new T.RingGeometry(0.93, 1, 48), lit(0xff3860))
  ring.rotation.x = -Math.PI / 2
  warning.add(ring)
  for (const s of [-1, 1])
    B(warning, glow, 0, 0, 0, 0.032, 0.016, 1.85).rotation.y = (s * Math.PI) / 4
  root.add(warning)
  a.warning = warning
  warning.visible = false
  return a
}
export function strike(a, l, d, hero, dodge, damage, perfect, fx, notify) {
  const rage = a.hp <= voltage / 2
  if (a.wind > 0) {
    a.wind = Math.max(0, a.wind - d)
    if (!a.wind) {
      const p = a.warning.position
      fx.burst(p, 'perfect')
      if (Math.hypot(hero.p.x - p.x, hero.p.z - p.z) < a.radius) {
        if (dodge > 0.12) perfect?.()
        else if (!dodge && !hero.stun && !(hero.lift > 0.76))
          damage(hero, rage ? 28 : 22, a)
      }
      a.cd = rage ? 1.12 : 1.85
    }
  } else if (l <= 17 && a.cd <= 0) {
    a.wind = rage ? 0.85 : 1.12
    a.radius = rage ? 2.35 : 2
    a.warning.position.set(hero.p.x, -4.74, hero.p.z)
    a.warning.scale.setScalar(a.radius)
    notify?.()
  } else if (l > 2.2) return rage ? 3.1 : 2.35
  return 0
}
export function chain(target, mobs, damage, hero, fx, connect) {
  let n = 0
  for (const m of mobs) {
    if (m === target || !m.hp || m.p.distanceToSquared(target.p) > 36) continue
    connect?.(target, m, n)
    fx.burst(m.p, 'perfect')
    damage(m, 2, hero, true)
    if (++n === 2) break
  }
}
