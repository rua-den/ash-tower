// Adapted from SunneV/Eteru-ThreeJS-VFX, src/blocks/combat/ribbonSlash.js
// Original blob d2cc5563d570c94fdd8cce79e1465b6cb329c311. Apache-2.0, see LICENSE and NOTICE.
// ASH TOWER changes: local -Z forward, custom sweep, tapered width and hip-relative height.
export function arcPoint(angle, radius, width, tilt, out, offset) {
  const cx = Math.sin(angle),
    cz = -Math.cos(angle),
    inner = Math.max(0.2, radius - width * 1.35)
  const cy = Math.sin(angle * 0.85) * Math.sin(tilt) * 0.95
  const yTilt = cz * Math.sin(tilt) * 0.48
  out[offset] = cx * inner
  out[offset + 1] = cy - yTilt * 0.35
  out[offset + 2] = cz * inner * Math.cos(tilt)
  out[offset + 3] = cx * radius
  out[offset + 4] = cy + yTilt * 0.35
  out[offset + 5] = cz * radius * Math.cos(tilt)
}
