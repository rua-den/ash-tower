import * as T from '../../vendor/three/three.js'

export const range = 16,
  recharge = 2.4,
  flight = 0.66
// Ground coordinates and collision constraints stay on the walkable surface.
// A separate ballistic offset drives the model and camera, never the save.
export function jumpState() {
  let elapsed = flight,
    landing = 0
  return {
    launch() {
      if (elapsed < flight || landing > 0.09) return false
      elapsed = 0
      landing = 0
      return true
    },
    step(dt, hero) {
      const active = elapsed < flight
      elapsed = Math.min(flight, elapsed + dt)
      const t = elapsed / flight
      landing = active && t === 1 ? 0.16 : Math.max(0, landing - dt)
      hero.lift = 4.4 * t * (1 - t)
      hero.tuck = Math.sin(Math.PI * t)
      hero.land = Math.sin((Math.PI * landing) / 0.16)
      hero.body.position.y = hero.lift
    },
    get airborne() {
      return elapsed < flight
    },
  }
}

// Aim down the center of the current camera. Trace again from the hand
// so the shoulder camera cannot shoot around a wall.
export function aimShot(cam, hero, mobs, walls, range = 16) {
  const direction = cam.getWorldDirection(new T.Vector3())
  const ray = new T.Ray(cam.position.clone(), direction)
  const origin = hero.p.clone()
  origin.y += 1.24 + (hero.lift || 0)
  const point = new T.Vector3(),
    sphere = new T.Sphere()
  let distance = range + origin.distanceTo(cam.position),
    target = null
  const block = () => {
    for (const wall of walls) {
      if (wall.containsPoint(ray.origin)) {
        distance = 0
        target = null
        break
      }
      if (ray.intersectBox(wall, point)) {
        const d = point.distanceTo(ray.origin)
        if (d < distance) {
          distance = d
          target = null
        }
      }
    }
  }
  block()
  for (const mob of mobs) {
    if (mob.hp <= 0 || mob.p.distanceTo(hero.p) > range) continue
    const delta = mob.p.clone().sub(hero.p)
    if (delta.x * direction.x + delta.z * direction.z <= 0) continue
    sphere.radius =
      (mob.boss ? 0.76 : 0.48) + Math.min(0.26, delta.length() * 0.018)
    for (const h of [0.52, 1.05, 1.47]) {
      sphere.center.copy(mob.p).y += h * (mob.boss ? 1.55 : 1)
      if (!ray.intersectSphere(sphere, point)) continue
      const d = point.distanceTo(ray.origin)
      if (d < distance) {
        distance = d
        target = mob
      }
    }
  }
  const dest = ray.at(distance, new T.Vector3())
  if (dest.clone().sub(origin).dot(direction) <= 0)
    return { origin, end: origin.clone(), target: null }
  const line = dest.sub(origin)
  distance = Math.min(range, line.length())
  ray.set(origin, line.normalize())
  block()
  return { origin, end: ray.at(distance, new T.Vector3()), target }
}
export function swordBeam(scene) {
  const group = new T.Group()
  for (const [size, color] of [
    [0.042, 0x76eaff],
    [0.017, 0xfff6d1],
  ]) {
    const part = new T.Mesh(
      new T.CylinderGeometry(size * 0.25, size, 1, 8),
      new T.MeshBasicMaterial({
        color,
        transparent: size > 0.03,
        opacity: size > 0.03 ? 0.44 : 1,
        depthWrite: size < 0.03,
      }),
    )
    group.add(part)
  }
  const up = new T.Vector3(0, 1, 0)
  group.visible = false
  scene.add(group)
  let remaining = 0
  return {
    fire({ origin, end }, color = 0x76eaff) {
      group.children[0].material.color.setHex(color)
      const line = end.clone().sub(origin)
      group.position.lerpVectors(origin, end, 0.5)
      group.scale.set(1, line.length(), 1)
      group.quaternion.setFromUnitVectors(up, line.normalize())
      remaining = 0.19
      group.visible = true
    },
    update(dt) {
      remaining = Math.max(0, remaining - dt)
      group.visible = remaining > 0
      group.scale.x = group.scale.z = remaining / 0.19
    },
  }
}
