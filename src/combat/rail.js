import * as T from '../../vendor/three/three.js'
import { B, E, lit, black, orange } from '../core/geometry.js'
const acid = lit(0xadff42)
export const squad = [
  ['runner', 0, 496],
  ['runner', -4, 500],
  ['spitter', 3, 504],
  ['runner', 4, 509],
  ['spitter', -2, 512],
]
export function mutant(a, kind, scene) {
  a.kind = kind
  const fast = kind === 'runner'
  a.hp = fast ? 4 : 6
  a.root.scale.set(...(fast ? [0.83, 0.94, 0.83] : [1.19, 1.08, 1.19]))
  a.home = a.p.clone()
  for (const s of [-1, 1]) {
    B(
      a.head,
      fast ? orange : acid,
      0.058 * s,
      0.045,
      -0.116,
      0.097,
      0.034,
      0.043,
    )
    if (fast) {
      B(a.head, black, 0.09 * s, 0.17, 0.016, 0.079, 0.22, 0.13).rotation.x =
        -0.43
      const arm = a.arms[s === 1 ? 1 : 0]
      for (const x of [-0.045, 0, 0.045])
        B(arm.hand, orange, x, -0.117, -0.051, 0.018, 0.222, 0.024).rotation.x =
          0.41
    } else
      for (let i = 0; i < 3; i++)
        E(
          a.ch,
          acid,
          s * (0.14 + i * 0.045),
          0.43 - i * 0.056,
          0.018,
          0.093,
          0.137,
          0.119,
        )
  }
  if (!fast) {
    E(a.head, acid, 0, -0.016, -0.135, 0.079, 0.069, 0.062)
    const mark = new T.Mesh(new T.RingGeometry(1.43, 1.62, 36), acid)
    mark.rotation.x = -Math.PI / 2
    mark.visible = false
    scene.add(mark)
    a.mark = mark
  }
  return a
}
// Commit to the player's position at wind-up. Sidestepping avoids the eruption.
export function spit(a, distance, d, hero, dodge, damage) {
  if (a.wind > 0) {
    a.wind = Math.max(0, a.wind - d)
    if (!a.wind) {
      const { x, z } = a.mark.position
      if (
        !hero.stun &&
        !dodge &&
        !(hero.lift > 0.65) &&
        Math.hypot(hero.p.x - x, hero.p.z - z) < 1.62
      )
        damage(hero, 16, a)
      a.cd = 2.35
    }
  } else if (distance > 12) return 1.56
  else if (a.cd <= 0) {
    a.wind = 0.9
    a.mark.position.copy(hero.p)
    a.mark.position.y += 0.052
  }
  return 0
}
