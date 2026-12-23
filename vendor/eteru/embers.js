// Adapted from SunneV/Eteru-ThreeJS-VFX, src/combat/bladeFlight.js
// Blob b5b2ef172fc12ed96d7f6634d3d4ac3125314865. Apache-2.0, see LICENSE and NOTICE.
// ASH TOWER: stream samples from the live rig into a bounded particle pool.
// Integrate acceleration relative to the current floor, including below the roof.
import * as T from '../three/three.js'
export function bladeEmbers(emit) {
  const pos = new T.Vector3(),
    velocity = new T.Vector3()
  let i = 0
  return (a, b) => {
    const dt = b.t - a.t
    if (dt <= 0 || dt > 0.075) return
    velocity.subVectors(b.far, a.far).divideScalar(dt)
    const speed = T.MathUtils.smoothstep(velocity.length(), 2, 14)
    if (speed === 0) return
    const phase = i++ * 2.399963,
      sin = Math.sin(phase),
      cos = Math.cos(phase)
    const life = 0.22 + 0.095 * sin
    pos.lerpVectors(b.far, b.near, 0.18 + 0.15 * cos)
    velocity.multiplyScalar(0.13 + 0.055 * cos)
    velocity.x += cos * 0.68
    velocity.y += 0.74 + 0.86 * sin
    velocity.z += sin * 0.62
    emit(pos, velocity, life, speed, i % 3 === 0)
  }
}
