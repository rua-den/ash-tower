import { max, r, V, clamp } from '../core/math.js'
export function follow(cam, sky, scene, hero, yaw, pitch, shake, d) {
  let dist = cam.aspect < 1 ? 4.12 : 3.66,
    side = cam.aspect < 1 ? 0.35 : 0.87
  let offset = new V(side, 0, dist).applyAxisAngle(new V(0, 1, 0), yaw)
  cam.position.copy(hero.p).add(offset)
  cam.position.y = max(0.56, 1.32 - Math.tan(pitch) * dist + 0.18)
  cam.rotation.order = 'YXZ'
  cam.rotation.set(pitch, yaw, 0)
  shake *= Math.exp(-d * 14)
  cam.position.y += (r() - 0.5) * shake
  sky.position.copy(cam.position)
  for (let obj of scene.children)
    if (obj.name === 'tank') {
      let v = obj.position.clone().sub(cam.position),
        u = hero.p.clone().sub(cam.position)
      v.y = u.y = 0
      obj.visible =
        v.addScaledVector(u, -clamp(v.dot(u) / u.lengthSq(), 0, 1)).length() >
        1.2
    }
  return shake
}
