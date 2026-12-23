// Hits fill a stagger bar. Only a full bar stuns and cancels the enemy's attack,
// so no weapon can hold an enemy still just by hitting it fast.
const weights = {
  sword: 1,
  spin: 2,
  beam: 1.5,
  book: 1.5,
  bow: 1.5,
  ak: 0.35,
  arc: 1.5,
  lance: 3,
  flare: 2,
  chime: 2,
}
export const limits = {
  mob: { max: 3, stun: 0.9 },
  boss: { max: 18, stun: 1.7 },
}
// After the stun the bar stays locked this long, and an untouched bar empties.
const recovery = 1.6,
  fade = 2.5
export const limitFor = (a) => (a.boss ? limits.boss : limits.mob)

// Returns true on the hit that breaks the enemy.
export function impact(a, weapon, extra = 0) {
  a.flinch = 0.12
  if (a.guard > 0) return false
  const limit = limitFor(a)
  a.poise = (a.poise || 0) + (weights[weapon] ?? 1) + extra
  a.fade = fade
  if (a.poise < limit.max) return false
  a.poise = 0
  a.stun = a.broken = limit.stun
  a.guard = limit.stun + recovery
  // Drop whatever attack was building or in flight.
  a.wind = 0
  if (a.rush) a.rush.left = 0
  if (a.wave) a.wave.radius = 0
  if (a.warning) a.warning.visible = false
  if (a.mark) a.mark.visible = false
  a.cd = Math.max(a.cd || 0, 0.6)
  return true
}

export function settle(a, d) {
  for (const key of ['flinch', 'broken', 'guard'])
    if (a[key]) a[key] = Math.max(0, a[key] - d)
  if (a.fade) {
    a.fade = Math.max(0, a.fade - d)
    if (!a.fade) a.poise = 0
  }
}
