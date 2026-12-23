import * as T from '../../vendor/three/three.js'
import { B, Y, E, lit, black, brass, iron } from '../core/geometry.js'
export const abbotHP = 108
export function crown(a) {
  a.abbot = true
  a.hp = abbotHP
  a.root.scale.setScalar(1.7)
  for (let i = -3; i <= 3; i++)
    B(a.head, i % 2 ? brass : jade, i * 0.11, 0.32, 0.12,
      0.075, 0.65 - Math.abs(i) * 0.11, 0.08).rotation.z = -i * 0.22
  return a
}
export const inspectorHP = 88
export const flare = {
  id: 'flare',
  name: 'Hỏa Liên',
  label: 'Bắn tỏa',
  range: 17,
  delay: 0.78,
  damage: 7,
  splash: 3,
  color: 0xff5033,
}
const ruby = lit(0xff4732),
  jade = lit(0x65ffd7)
export function bellKeeper(a, scene, boss = false) {
  a.kind = boss ? 'inspector' : 'bell'
  a.boss = boss
  a.hp = boss ? inspectorHP : 9
  a.home = a.p.clone()
  a.root.scale.setScalar(boss ? 1.49 : 1.13)
  const glow = boss ? ruby : jade
  Y(a.head, black, 0, 0.16, 0, boss ? 0.52 : 0.63, 0.075, boss ? 0.52 : 0.63)
  Y(a.head, boss ? iron : brass, 0, 0.225, 0, 0.32, 0.142, 0.32)
  B(a.head, glow, 0, 0.048, -0.145, 0.235, 0.033, 0.04)
  for (const s of [-1, 1]) {
    B(
      a.ch,
      boss ? 0x86202c : 0x166450,
      s * 0.118,
      0.23,
      -0.138,
      0.216,
      0.53,
      0.104,
    ).rotation.z = -s * 0.14
    B(a.ch, brass, s * 0.058, 0.32, -0.199, 0.022, 0.36, 0.024).rotation.z =
      -s * 0.29
    const { hand, arm } = a.arms[s > 0 ? 1 : 0]
    B(arm, brass, s * 0.046, 0.06, 0, 0.247, 0.071, 0.235)
    if (s === 1 || boss) {
      Y(hand, brass, 0, -0.19, 0, 0.25, 0.25, 0.25)
      Y(hand, glow, 0, -0.301, 0, 0.34, 0.052, 0.34)
      E(hand, black, 0, -0.335, 0, 0.065, 0.074, 0.065)
    }
  }
  const ring = new T.Mesh(new T.RingGeometry(0.965, 1, 48), glow)
  ring.rotation.x = -Math.PI / 2
  ring.visible = false
  scene.add(ring)
  a.warning = ring
  a.wave = { radius: 0, hit: false }
  return a
}
// A ring sweeps across the floor. Resolve its crossing once even at low frame rates.
export function toll(a, l, d, hero, dodge, damage, notify) {
  const wave = a.wave,
    rage = a.boss && a.hp <= (a.abbot ? abbotHP : inspectorHP) / 2
  if (wave.radius) {
    // The abbot sends a second pulse from the same origin after enrage.
    const old = wave.radius
    wave.radius += d * (rage ? 12 : a.boss ? 9 : 7)
    const p = a.warning.position,
      dist = Math.hypot(hero.p.x - p.x, hero.p.z - p.z)
    if (
      !wave.hit &&
      !wave.cued &&
      dist - wave.radius < (rage ? 3.8 : a.boss ? 3 : 2.4)
    ) {
      wave.cued = true
      notify?.(true)
    }
    if (!wave.hit && dist >= old - 0.55 && dist <= wave.radius + 0.55) {
      wave.hit = true
      if (!dodge && !hero.stun && !(hero.lift > 0.45))
        damage(hero, a.boss ? (rage ? 30 : 23) : 14, a)
    }
    if (wave.radius > (a.boss ? 23 : 15)) {
      if (a.abbot && rage && !wave.echo) {
        wave.echo = true
        wave.radius = 0.35
        wave.hit = wave.cued = false
        notify?.()
      } else wave.radius = 0
      a.cd = rage ? 0.65 : a.boss ? 1.15 : 2.3
    }
  } else if (a.wind > 0) {
    a.wind = Math.max(0, a.wind - d)
    if (!a.wind) {
      wave.radius = 0.35
      wave.hit = false
      wave.cued = false
    }
  } else if (l < (a.boss ? 19 : 12) && a.cd <= 0) {
    wave.echo = false
    a.wind = rage ? 0.68 : 1.05
    a.warning.position.copy(a.p)
    a.warning.position.y += 0.1
    notify?.()
  } else if (l > 3) return a.boss ? 2.85 : 1.88
  a.warning.scale.setScalar(wave.radius || 0.88 + 0.18 * Math.cos(a.wind * 21))
  return 0
}
// Test the cone from the same origin as the tracer, including room walls.
export function spread(shot, mobs, walls) {
  const axis = shot.end.clone().sub(shot.origin).normalize()
  const result = [],
    v = new T.Vector3(),
    pt = new T.Vector3()
  const ray = new T.Ray(shot.origin, v)
  for (const mob of mobs) {
    if (!mob.hp || mob === shot.target) continue
    v.copy(mob.p)
    v.y += 1.22
    v.sub(shot.origin)
    const length = v.length()
    if (length > flare.range || v.normalize().dot(axis) < 0.927) continue
    if (
      walls.some(
        (b) =>
          b.containsPoint(shot.origin) ||
          (ray.intersectBox(b, pt) && pt.distanceTo(shot.origin) < length),
      )
    )
      continue
    result.push(mob)
  }
  return result
}
