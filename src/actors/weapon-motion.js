import { clips } from './weapon-curves.js'
const entries = Object.fromEntries(
  Object.entries(clips).map(([id, clip]) => [id, Object.entries(clip)]),
)
// Interpolate the Blender tracks on the simulation clock, independent of render FPS.
export function sample(out, id, t) {
  const frame = Math.max(0, Math.min(100, t * 100)),
    i = Math.min(99, Math.floor(frame))
  for (const [field, values] of entries[id]) {
    out[field] = (values[i] + (values[i + 1] - values[i]) * (frame - i)) / 10000
  }
  return out
}
export const ready = Object.fromEntries(
  ['bow', 'book', 'ak'].map((id) => [
    id,
    sample(
      { draw: 0, chant: 0, release: 0, tilt: 0, reach: 0, drop: 0, phase: 0 },
      id === 'ak' ? 'reload' : id,
      0,
    ),
  ]),
)
export function activePose(hero) {
  return hero.motion?.phase > 0
    ? hero.motion
    : ready[
        hero.weapon === 'flare' ||
        hero.weapon === 'ember' || hero.weapon === 'nova' || hero.weapon === 'shard' || hero.weapon === 'lance' ||
        hero.weapon === 'arc'
          ? 'ak'
          : hero.weapon
      ]
}
