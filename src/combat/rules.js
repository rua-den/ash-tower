export const duration = (heavy) => (heavy ? 0.78 : 0.43)
export function swing(remaining, heavy) {
  const p = 1 - remaining / duration(heavy)
  const u = Math.max(0, Math.min(1, (p - 0.11) * 1.7))
  return { p, q: u * u * (3 - 2 * u) }
}
export function hitPower(distance, angle, heavy) {
  if (distance >= (heavy ? 2.85 : 2.36)) return 0
  if (heavy) return 2
  return Math.cos(angle) > 0.19 ? 1 : 0
}

// Push distance in metres: 0.32 at 1 damage, 0.84 from 2 up, linear between,
// so a small damage upgrade never turns a light hit into a heavy shove.
export function knockback(damage) {
  return damage <= 1 ? 0.32 * damage : 0.32 + 0.52 * Math.min(1, damage - 1)
}

// Crossing the contact instant once works even if a slow frame spans the whole windup.
export function crossedContact(before, after, heavy) {
  const threshold = heavy ? 0.44 : 0.259
  return before >= threshold && after < threshold
}
