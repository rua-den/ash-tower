import { sample } from '../actors/weapon-motion.js'
// A single simulation clock drives both cameras. Debit only at release.
export function supplies(data = {}) {
  const read = (name, cap) =>
    Number.isFinite(data?.[name])
      ? Math.max(0, Math.min(cap, Math.floor(data[name])))
      : cap
  return {
    mag: read('mag', 30),
    reserve: read('reserve', 90),
    arrows: read('arrows', 18),
    mana: read('mana', 100),
  }
}
const durations = { bow: 0.79, book: 1.45, reload: 1.75 }
const smooth = (t, a, b) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
export function sequence(pool) {
  const pose = { draw: 0, chant: 0, tilt: 0, drop: 0, reach: 0, release: 0 }
  let kind = '',
    t = 0,
    spent = false
  function cancel() {
    t = 0
    kind = ''
    for (const k in pose) pose[k] = 0
  }
  function start(id) {
    if (kind) return false
    if (id === 'ember') {
      if (pool.mana < 15) return false
      pool.mana -= 15
      return true
    }
    if (id === 'nova') {
      if (pool.mana < 20) return false
      pool.mana -= 20
      return true
    }
    if (id === 'shard') {
      if (pool.mana < 9) return false
      pool.mana -= 9
      return true
    }
    if (id === 'flare') {
      if (pool.mana < 16) return false
      pool.mana -= 16
      return true
    }
    if (id === 'lance') {
      if (pool.mana < 18) return false
      pool.mana -= 18
      return true
    }
    if (id === 'arc') {
      if (pool.mana < 12) return false
      pool.mana -= 12
      return true
    }
    if (id === 'ak' && pool.mag) {
      pool.mag--
      return true
    }
    if (id === 'ak') id = 'reload'
    if (id === 'reload' && (!pool.reserve || pool.mag === 30)) return false
    if (
      (id === 'bow' && !pool.arrows) ||
      (id === 'book' && pool.mana < 25) ||
      !durations[id]
    )
      return false
    kind = id
    sample(pose, kind, 0)
    spent = false
    return true
  }
  function step(dt) {
    if (kind !== 'book') pool.mana = Math.min(100, pool.mana + dt * 9)
    if (!kind) return
    t = Math.min(1, t + dt / durations[kind])
    const curve = (a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d))
    pose.phase = t
    sample(pose, kind, t)
    let event
    if (kind === 'reload') {
      if (!spent && t >= 0.74) {
        const n = Math.min(pool.reserve, 30 - pool.mag)
        pool.mag += n
        pool.reserve -= n
        event = 'insert'
        spent = true
      }
    } else {
      const bow = kind === 'bow',
        point = bow ? 0.68 : 0.57
      pose.release = curve(point, point + 0.09, point + 0.12, 1)
      if (!spent && t >= point) {
        if (bow) pool.arrows--
        else pool.mana -= 25
        event = kind
        spent = true
      }
    }
    if (t === 1) cancel()
    return event
  }
  return {
    start,
    step,
    cancel,
    pose,
    get kind() {
      return kind
    },
    get remaining() {
      return kind ? (1 - t) * durations[kind] : 0
    },
  }
}
