import * as T from '../../vendor/three/three.js'
// Solve in torso space, keeping the elbow on its own side of the chest.
export function reach(arm, elbow, hand) {
  const axis = new T.Vector3(),
    pole = new T.Vector3(),
    fore = new T.Vector3()
  const palm = new T.Vector3(0.017, -0.087, -0.014)
  const a = elbow.position.length()
  const upper = elbow.position.clone().normalize(),
    lower = hand.position.clone().normalize()
  const side = Math.sign(arm.position.x)
  return (point) => {
    // Solve up to the glove contact point, not the wrist bone.
    lower.copy(palm).applyQuaternion(hand.quaternion).add(hand.position)
    const b = lower.length()
    lower.normalize()
    axis.subVectors(point, arm.position)
    const d = T.MathUtils.clamp(axis.length(), 0.085, a + b - 0.001)
    axis.normalize()
    const along = (a * a - b * b + d * d) / (2 * d)
    pole.set(0.72 * side, -1, 0.25)
    pole
      .addScaledVector(axis, -pole.dot(axis))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, a * a - along * along)))
      .addScaledVector(axis, along)
    fore.copy(axis).multiplyScalar(d).sub(pole).normalize()
    arm.quaternion.setFromUnitVectors(upper, pole.normalize())
    fore.applyQuaternion(elbow.quaternion.copy(arm.quaternion).invert())
    elbow.quaternion.setFromUnitVectors(lower, fore)
  }
}
