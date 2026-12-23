import { slam } from './warden.js'
import { min, max, atan2 } from '../core/math.js'
import { V } from '../core/math.js'
const direction = new V(),
  separation = new V()
export function advanceZombies({
  hero,
  zombies,
  d,
  awake,
  dodge,
  damage,
  turn,
  pose,
  bounds,
  fx,
  perfect,
}) {
  for (let a of zombies) {
    if (!a.hp) {
      if (a.boss) a.warning.visible = false
      a.death += d
      a.body.rotation.x = -min(1.5, a.death * 4)
      a.body.position.y = max(0.17, 0.93 - a.death * 2)
      if (a.death > 0.38 && a.root.visible) {
        a.root.visible = false
        fx.burst(a.p, 'ash')
      }
      continue
    }
    if (a.push) {
      const f = 1 - Math.exp(-14 * d)
      a.p.addScaledVector(a.push, f)
      a.push.multiplyScalar(1 - f)
      if (a.push.lengthSq() < 0.0001) a.push = null
    }
    let u = direction.subVectors(hero.p, a.p),
      l = u.length(),
      s = 0
    u.normalize()
    a.stun = max(0, a.stun - d)
    a.cd -= d
    if (awake && !a.stun) {
      turn(a.root, atan2(-u.x, -u.z), min(1, 6 * d))
      if (a.boss) {
        s = slam(a, l, d, hero, dodge, damage, perfect)
        a.p.addScaledVector(u, s * d)
      } else if (a.wind > 0) {
        a.wind -= d
        if (a.wind <= 0) {
          if (l < 1.67 && dodge > 0.12) perfect?.()
          if (l < 1.67 && !dodge && !hero.stun && !(hero.lift > 0.86))
            damage(hero, 12, a)
          a.cd = 1.3
        }
      } else if (l > 1.13) {
        s = 1.01 + a.z * 0.104
        a.p.addScaledVector(u, s * d)
      } else if (a.cd <= 0) a.wind = 0.5
    }
    if (l < 0.84) a.p.addScaledVector(u, l - 0.84)
    for (let b of zombies)
      if (b !== a && b.hp) {
        let delta = separation.subVectors(a.p, b.p),
          n = delta.length()
        if (n < 0.88) a.p.addScaledVector(delta.normalize(), (0.88 - n) * 0.5)
      }
    bounds(a)
    pose(a, d, s)
    if (a.boss) a.warning.visible = a.wind > 0
    else fx.warn?.(a)
  }
}
