import * as T from '../../vendor/three/three.js'
export const { sin, cos, PI, abs, hypot, min, max, atan2, random: r } = Math,
  V = T.Vector3,
  clamp = (x, a, b) => max(a, min(b, x)),
  mix = T.MathUtils.lerp
