import { r, V, clamp } from '../core/math.js'
import { Ray } from '../../vendor/three/three.js'
import { ground } from '../world/route.js'
const ray = new Ray(),
  hit = new V(),
  up = new V(0, 1, 0),
  offset = new V()
export function cameraLimit(anchor, goal, walls) {
  ray.origin.copy(anchor)
  ray.direction.subVectors(goal, anchor)
  let range = ray.direction.length()
  ray.direction.normalize()
  for (const box of walls)
    if (ray.intersectBox(box, hit))
      range = Math.min(range, Math.max(0.08, hit.distanceTo(anchor) - 0.08))
  return range
}
export function follow(
  cam,
  sky,
  scene,
  hero,
  yaw,
  pitch,
  shake,
  d,
  walls = [],
  settings = { first: false, shake: 0 },
) {
  if (settings.first) {
    cam.position.copy(hero.p)
    cam.position.y += 1.64
    cam.userData.range = undefined
  } else {
    const dist = cam.aspect < 1 ? 4.12 : 3.66,
      side = cam.aspect < 1 ? 0.35 : 0.78
    offset.set(side, -Math.tan(pitch) * dist, dist).applyAxisAngle(up, yaw)
    const anchor = hero.p.clone()
    anchor.y += 1.5
    const goal = offset.clone().add(anchor)
    goal.y = Math.max(ground(goal.z) + 0.36, goal.y)
    const limit = cameraLimit(anchor, goal, walls)
    const length = Math.min(limit, (cam.userData.range ?? limit) + d * 7.2)
    cam.userData.range = length
    cam.position.copy(anchor).addScaledVector(ray.direction, length)
    hero.body.visible = length > 1.03
  }
  hero.root.visible = !settings.first
  cam.rotation.order = 'YXZ'
  cam.rotation.set(pitch, yaw, 0)
  shake *= Math.exp(-d * 14)
  cam.position.y += (r() - 0.5) * shake * (settings.shake / 100)
  sky.position.copy(cam.position)
  for (const obj of scene.children)
    if (obj.name === 'tank') {
      const v = obj.position.clone().sub(cam.position),
        u = hero.p.clone().sub(cam.position)
      v.y = u.y = 0
      obj.visible =
        v
          .addScaledVector(
            u,
            -clamp(v.dot(u) / Math.max(0.00001, u.lengthSq()), 0, 1),
          )
          .length() > 1.2
    }
  return shake
}
