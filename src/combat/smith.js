import { B, g, lit, iron, brass } from '../core/geometry.js'
export const smithHP = 168
export const ember = {
  id: 'ember', name: 'Hồng Tâm', label: 'Hút máu',
  delay: 0.59, range: 24, damage: 10, color: 0xff4869,
}
export function siphon(hero, target) {
  if (hero.hp > 0 && target?.hp > 0)
    hero.hp = Math.min(100, hero.hp + Math.min(4, target.hp))
}
const hot = lit(ember.color)
export function smith(a, root, boss = true) {
  a.kind = 'smith'
  a.home = a.p.clone()
  a.boss = boss
  a.hp = boss ? smithHP : 14
  a.root.scale.setScalar(boss ? 1.8 : 1.1)
  B(a.head, iron, 0, 0.09, -0.09, 0.39, 0.34, 0.25)
  B(a.head, hot, 0, 0.09, -0.222, 0.32, 0.044, 0.02)
  for (const side of [-1,1]) {
    const {arm,hand} = a.arms[side > 0 ? 1 : 0]
    B(arm, brass, 0, 0.09, 0, 0.33, 0.24, 0.31)
    if (side < 0 && !boss) continue
    B(hand, iron, 0, 0, -0.19, 0.058, 0.06, 0.6)
    B(hand, brass, 0, 0, -0.43, 0.28, 0.46, 0.22)
    B(hand, hot, 0, 0, -0.43, 0.3, 0.27, 0.24)
  }
  a.warning = g(root)
  a.warning.visible = false
  a.long = B(a.warning, hot, 0, 0, 0, 1, 0.025, 1)
  a.wide = B(a.warning, hot, 0, 0.002, 0, 1, 0.025, 1)
  a.vertical = false
  return a
}
// Draw and resolve the same rectangles, clipped to the playable floor.
export function hammer(a, l, dt, hero, dodge, damage, perfect, fx, notify) {
  const rage = a.boss && a.hp <= smithHP / 2
  if (a.wind > 0) {
    a.wind = Math.max(0, a.wind - dt)
    if (a.wind) return 0
    const p = a.warning.position
    fx.burst(p,'perfect')
    if ((a.long.visible && Math.abs(hero.p.x-p.x) <= a.half) ||
        (a.wide.visible && Math.abs(hero.p.z-p.z) <= a.half)) {
      if (dodge > 0.12) perfect?.()
      else if (!dodge && !hero.stun && !(hero.lift > 0.65))
        damage(hero, a.boss ? 30 : 14, a)
    }
    a.cd = rage ? 0.85 : a.boss ? 1.25 : 2.45
  } else if (a.cd <= 0 && l < 19) {
    a.vertical = !a.vertical
    a.wind = rage ? 1.06 : 1.22
    a.half = a.boss ? 1.22 : 0.85
    const {x,z} = hero.p
    a.warning.position.set(x,-4.72,z)
    a.long.visible = rage || a.vertical
    a.wide.visible = rage || !a.vertical
    a.long.position.z = (a.boss ? 2172 : 2412) - z
    a.wide.position.x = -x
    a.long.scale.set(2*a.half,1,26)
    a.wide.scale.set(13,1,2*a.half)
    notify?.(rage ? 'Búa chữ thập · Né chéo!' : a.vertical ? 'Né sang bên!' : 'Tiến hoặc lùi!')
  } else if (l > 3) return 2.65
  return 0
}
