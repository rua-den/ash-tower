import { V, clamp } from '../core/math.js'
import { Ray } from '../../vendor/three/three.js'
import { ground } from '../world/route.js'
const ray = new Ray(),
  hit = new V(),
  up = new V(0, 1, 0),
  offset = new V(),
  anchor = new V(),
  goal = new V(),
  v = new V(),
  u = new V()

// Integrate input once per rendered frame. Keep yaw unwrapped across ±π.
// The same filtered heading drives movement, first-person hits and the lens.
export function lookFilter(yaw, pitch) {
  let targetYaw = yaw,
    targetPitch = pitch
  function reset(y, p) {
    targetYaw = y
    targetPitch = p
  }
  function push(x, y, first) {
    targetYaw -= x
    targetPitch = clamp(
      targetPitch - y,
      first ? -1.2 : -0.88,
      first ? 1.18 : 0.39,
    )
  }
  function step(y, p, d, prefs) {
    const tau = ((prefs.first ? 0.039 : 0.068) * prefs.smoothing) / 100
    const gain = tau ? -Math.expm1(-d / tau) : 1
    const mix = (a, b) => (Math.abs(a - b) < 0.00001 ? b : a + (b - a) * gain)
    return [mix(y, targetYaw), mix(p, targetPitch)]
  }
  return { reset, push, step }
}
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
  const state = cam.userData
  // Smooth elevation at the ends of the ramp, without any head-bob.
  const delta = hero.p.y - (state.floor ?? hero.p.y)
  const tau = (settings.smoothing ?? 0) * 0.001
  state.floor =
    !tau || Math.abs(delta) > 1.1
      ? hero.p.y
      : hero.p.y - delta * Math.exp(-d / tau)
  const lift = (hero.lift || 0) * (settings.first ? 0.78 : 1)
  if (settings.first) {
    cam.position.copy(hero.p)
    cam.position.y = state.floor + 1.64 + lift
    state.blocked = 0
    cam.userData.range = undefined
  } else {
    const dist = cam.aspect < 1 ? 4.12 : 3.66,
      side = cam.aspect < 1 ? 0.35 : 0.78
    offset.set(side, -Math.tan(pitch) * dist, dist).applyAxisAngle(up, yaw)
    anchor.copy(hero.p)
    anchor.y = state.floor + 1.5 + lift
    goal.copy(offset).add(anchor)
    goal.y = Math.max(ground(goal.z) + 0.36, goal.y)
    const desired = goal.distanceTo(anchor)
    const limit = cameraLimit(anchor, goal, walls)
    // Retract immediately for cover. Only ease the return from obstruction,
    // so free pitch movement never shortens the orbit.
    const excess = Math.max(0, desired - limit)
    const blocked = Math.max(excess, (state.blocked ?? 0) * Math.exp(-d * 10))
    state.blocked = blocked < 0.001 ? 0 : blocked
    const length = Math.min(limit, Math.max(0.08, desired - state.blocked))
    cam.userData.range = length
    cam.position.copy(anchor).addScaledVector(ray.direction, length)
    hero.body.visible = length > (hero.body.visible ? 0.94 : 1.1)
  }
  hero.root.visible = !settings.first
  cam.rotation.order = 'YXZ'
  cam.rotation.set(pitch, yaw, 0)
  shake *= Math.exp(-d * 14)
  state.shakePhase = ((state.shakePhase || 0) + d * 54) % (2 * Math.PI)
  cam.position.y +=
    0.45 * Math.sin(state.shakePhase) * shake * ((settings.shake ?? 0) / 100)
  sky.position.copy(cam.position)
  for (const obj of scene.children)
    if (obj.name === 'tank') {
      v.copy(obj.position).sub(cam.position)
      u.copy(hero.p).sub(cam.position)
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
