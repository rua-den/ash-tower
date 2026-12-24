import * as T from '../../vendor/three/three.js'
import { B, lit, brass } from '../core/geometry.js'
import { conductor } from './conductor.js'

export const oracleHP = 152
export const nova = {
  id: 'nova', name: 'Nhật Thực', label: 'Bắn nổ',
  delay: 0.88, range: 28, damage: 13, color: 0xff9857,
}
export function detonate(target, mobs, hero, damage, fx) {
  fx.burst(target.p, 'perfect')
  for (const m of mobs) {
    if (m !== target && m.hp && m.p.distanceToSquared(target.p) <= 12.25)
      damage(m, 7, hero, true)
  }
}
const gold = lit(nova.color)
export function oracle(a, root, boss = true) {
  conductor(a, root)
  a.kind = 'oracle'
  a.boss = boss
  a.hp = boss ? oracleHP : 12
  a.root.scale.setScalar(boss ? 1.78 : 1.04)
  for (let i = -4; i <= 4; i++) {
    const angle = i * Math.PI / 7
    B(a.head, i % 2 ? brass : gold, Math.sin(angle)*0.44,
      0.08+Math.cos(angle)*0.44, 0.18, 0.062, boss ? 0.29 : 0.13, 0.06).rotation.z = -angle
  }
  const halo = new T.Mesh(new T.RingGeometry(0.42, 1, 48),
    new T.MeshBasicMaterial({ color: 0xff6b28, transparent: true, opacity: 0.42, depthWrite: false }))
  halo.rotation.x = -Math.PI/2
  a.warning.add(halo)
  a.halo = halo
  a.outer = false
  return a
}
// Lock each impact to the position shown by the telegraph, even if HP changes mid-cast.
export function eclipse(a, distance, dt, hero, dodge, damage, perfect, fx, notify) {
  const rage = a.boss && a.hp <= oracleHP / 2
  if (a.wind > 0) {
    a.wind = Math.max(0, a.wind - dt)
    if (!a.wind) {
      const p = a.warning.position
      const r = Math.hypot(hero.p.x-p.x, hero.p.z-p.z)
      fx.burst(p, 'perfect')
      if (r < a.radius && (!a.outer || r >= a.radius*0.42)) {
        if (dodge > 0.12) perfect?.()
        else if (!dodge && !hero.stun && !(hero.lift > 0.76))
          damage(hero, a.boss ? 28 : 15, a)
      }
      a.cd = rage ? 0.64 : a.boss ? 1.18 : 2.4
    }
  } else if (distance < 20 && a.cd <= 0) {
    a.outer = rage && !a.outer
    a.wind = rage ? 0.9 : 1.15
    a.radius = a.outer ? 5 : a.boss ? 2.6 : 1.8
    a.warning.position.set(hero.p.x,-4.72,hero.p.z)
    a.warning.scale.setScalar(a.radius)
    for (const part of a.warning.children)
      part.visible = part === a.halo ? a.outer : !a.outer
    notify?.(a.outer ? 'Đứng giữa vòng cam!' : 'Sao rơi · Rời vòng đỏ!')
  } else if (distance > 4) return a.boss ? 2.6 : 2
  return 0
}
