import * as T from '../../vendor/three/three.js'
import { B, E, Y, g, lit, iron, brass, black } from '../core/geometry.js'
export const ramHP = 80
export const lance = {
  id: 'lance',
  name: 'Xuyên Tâm',
  label: 'Bắn xuyên',
  delay: 0.85,
  range: 36,
  damage: 6,
  color: 0xff9338,
}
const flame = lit(lance.color),
  purple = lit(0xdb85ff)
export function rammer(a, root, boss = false) {
  a.kind = boss ? 'bull' : 'charger'
  a.hp = boss ? ramHP : 8
  a.boss = boss
  a.home = a.p.clone()
  a.root.scale.set(...(boss ? [1.83, 1.56, 1.73] : [1.08, 0.94, 1.04]))
  const hot = boss ? flame : purple
  B(a.head, black, 0, 0.08, -0.093, 0.34, 0.24, 0.18)
  B(a.head, hot, 0, 0.084, -0.194, 0.29, 0.034, 0.024)
  for (const s of [-1, 1]) {
    const arm = a.arms[s > 0 ? 1 : 0].arm
    B(arm, iron, s * 0.055, 0.004, -0.026, 0.31, 0.28, 0.39).rotation.z =
      s * 0.27
    Y(
      a.head,
      boss ? brass : hot,
      s * 0.21,
      0.19,
      -0.11,
      0.079,
      0.32,
      0.079,
    ).rotation.z = -s * 0.53
    for (let j = 0; j < 3; j++)
      B(
        arm,
        hot,
        s * 0.068,
        0.074 - j * 0.055,
        -0.23,
        0.184,
        0.018,
        0.02,
      ).rotation.z = -s * 0.23
    if (boss) {
      B(a.ch, iron, s * 0.12, 0.28, -0.137, 0.245, 0.43, 0.2).rotation.y =
        s * 0.28
      B(a.ch, brass, s * 0.108, 0.27, -0.244, 0.248, 0.062, 0.035).rotation.z =
        s * 0.38
      E(a.arms[s > 0 ? 1 : 0].hand, black, 0, -0.082, 0, 0.17, 0.18, 0.17)
    }
  }
  const warning = g(root)
  for (const x of [-1, 1]) B(warning, hot, x, 0, 0, 0.065, 0.024, 1)
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      B(
        warning,
        hot,
        s * 0.23,
        0.005,
        i * 0.25 - 0.39,
        0.47,
        0.018,
        0.025,
      ).rotation.y = s * 0.075
  a.warning = warning
  warning.visible = false
  a.rush = { dir: new T.Vector3(), left: 0, width: boss ? 1.16 : 0.78 }
  return a
}
export function charge(a, u, l, d, hero, dodge, damage, perfect, notify) {
  const r = a.rush,
    rage = a.boss && a.hp <= (a.rageAt ?? ramHP / 2)
  if (a.wind > 0) {
    a.wind = Math.max(0, a.wind - d)
    if (!a.wind) {
      r.left = r.length
      r.hit = false
    }
  } else if (r.left > 0) {
    const step = Math.min(r.left, d * (a.kind === 'wisp' ? 21 : rage ? 19 : 14))
    a.p.addScaledVector(r.dir, step)
    r.left -= step
    if (!r.hit && a.p.distanceToSquared(hero.p) <= r.width * r.width) {
      r.hit = true
      if (dodge > 0.12) perfect?.()
      else if (!dodge && !(hero.lift > 0.83)) {
        // A solid contact ends the charge before the horns reach the camera.
        a.p.addScaledVector(r.dir, -step)
        r.left = 0
        if (!hero.stun) damage(hero, a.boss ? (rage ? 32 : 25) : 15, a)
      }
    }
    if (!r.left) {
      // Re-aim the second charge only after the first has finished.
      if (a.kind === 'guardian' && rage) {
        r.follow = !r.follow
        a.cd = r.follow ? 0.16 : 1.55
      } else a.cd = rage ? 1.04 : 1.72
    }
    return 5
  } else if (l < (a.boss ? 15 : 9) && a.cd <= 0) {
    r.dir.copy(u)
    if (!l) r.dir.set(0, 0, -1)
    r.length = Math.max(2, l + 1.6)
    a.wind = a.kind === 'wisp' ? 0.58 : r.follow ? 0.55 : a.boss ? (rage ? 0.72 : 1.05) : 0.82
    a.warning.position.copy(a.p).addScaledVector(r.dir, r.length / 2)
    a.warning.position.y += 0.085
    a.warning.rotation.y = Math.atan2(r.dir.x, r.dir.z)
    a.warning.scale.set(r.width, 1, r.length)
    notify?.()
  } else if (l > 1.85) {
    const speed = a.boss ? 2.65 : 3.25
    a.p.addScaledVector(u, speed * d)
    return speed
  }
  return 0
}
// Continue the hand ray through aligned bodies, stopping at the first wall.
export function pierce(shot, mobs, walls) {
  if (!shot.target) return []
  const ray = new T.Ray(
    shot.origin,
    shot.end.clone().sub(shot.origin).normalize(),
  )
  const point = new T.Vector3(),
    sphere = new T.Sphere()
  let limit = lance.range
  for (const wall of walls)
    if (ray.intersectBox(wall, point))
      limit = Math.min(limit, point.distanceTo(ray.origin))
  const hits = []
  for (const m of mobs) {
    if (!m.hp || m === shot.target) continue
    sphere.radius = m.boss ? 0.86 : 0.61
    for (const y of [0.52, 1.08, 1.54]) {
      sphere.center.copy(m.p).y += y * (m.boss ? 1.5 : 1)
      if (
        ray.intersectSphere(sphere, point) &&
        point.distanceTo(ray.origin) < limit
      ) {
        hits.push(m)
        break
      }
    }
  }
  ray.at(limit, shot.end)
  return hits
}
