import { hammer } from './smith.js'
import { eclipse } from './eclipse.js'
import { toll } from './bell.js'
import { charge } from './ram.js'
import { strike } from './conductor.js'
import { spit } from './rail.js'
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
  bell,
  rush,
  shock,
  poison,
  perfect,
}) {
  for (let a of zombies) {
    if (a.mark) a.mark.visible = false
    if (!a.hp) {
      if (a.warning) a.warning.visible = false
      if (a.death > 0.38 && !a.root.visible) continue
      a.death += d
      a.body.rotation.x = -min(1.5, a.death * 4)
      a.body.position.y = max(0.17, 0.93 - a.death * 2)
      if (a.death > 0.38 && a.root.visible) {
        a.root.visible = false
        fx.burst(a.p, 'ash')
        if (a.home) {
          a.root.removeFromParent()
          a.mark?.removeFromParent()
          a.warning?.removeFromParent()
        }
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
      if (!a.rush || (!a.wind && !a.rush.left))
        turn(a.root, atan2(-u.x, -u.z), min(1, 6 * d))
      if (a.kind === 'smith') {
        s = hammer(a,l,d,hero,dodge,damage,perfect,fx,shock)
        a.p.addScaledVector(u,s*d)
      } else if (a.kind === 'oracle') {
        s = eclipse(a,l,d,hero,dodge,damage,perfect,fx,shock)
        a.p.addScaledVector(u,s*d)
      } else if (a.wave) {
        s = toll(a, l, d, hero, dodge, damage, bell)
        a.p.addScaledVector(u, s * d)
      } else if (a.rush)
        s = charge(a, u, l, d, hero, dodge, damage, perfect, rush)
      else if (a.mark) {
        const winding = a.wind > 0
        s = spit(a, l, d, hero, dodge, damage)
        if (!winding && a.wind > 0) poison?.()
        a.p.addScaledVector(u, s * d)
        a.mark.visible = a.wind > 0
      } else if (a.boss) {
        s =
          a.kind === 'conductor'
            ? strike(a, l, d, hero, dodge, damage, perfect, fx, shock)
            : slam(a, l, d, hero, dodge, damage, perfect)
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
        s = a.kind === 'runner' ? (l > 4 ? 3.8 : 2.55) : 1.01 + a.z * 0.104
        a.p.addScaledVector(u, s * d)
      } else if (a.cd <= 0) a.wind = a.kind === 'runner' ? 0.34 : 0.5
    }
    if (a.rush && !a.rush.left && !a.wind) {
      const gap = a.boss ? 1.8 : 0.95
      const delta = separation.subVectors(a.p, hero.p)
      if (delta.lengthSq() < gap * gap) {
        if (!delta.lengthSq()) delta.set(0, 0, 1)
        a.p.copy(hero.p).addScaledVector(delta.normalize(), gap)
      }
    }
    if (!a.rush && l < 0.84) a.p.addScaledVector(u, l - 0.84)
    for (let b of zombies)
      if (b !== a && b.hp) {
        let delta = separation.subVectors(a.p, b.p),
          n = delta.length()
        if (n < 0.88) a.p.addScaledVector(delta.normalize(), (0.88 - n) * 0.5)
      }
    bounds(a)
    pose(a, d, s)
    if (a.warning) a.warning.visible = a.wind > 0 || !!a.wave?.radius
    else if (!a.mark) fx.warn?.(a)
  }
}
