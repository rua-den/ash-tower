// One hunt: wave, boss, then bank one core or stay for the enraged wave.
// Cores count only once carried home. XP is kept whatever happens.
import { trialState } from '../world/expedition.js'

export const reward = { mob: 10, boss: 150 }
export const toughness = 2

// A disposable campaign state that opens the forest without touching a save.
export function arenaState(runs) {
  const state = trialState('tang-2')
  state.gear = ['sword', 'book', 'bow', 'ak', 'chime']
  state.weapon = 'sword'
  // The three forest habitats take turns, so runs do not all look alike.
  state.expedition.day = (runs % 3) + 1
  return state
}

export function hunt(record) {
  const state = { phase: 'ready', pending: 0, result: '', earned: 0 }
  function finish(result) {
    if (state.phase === 'done') return
    if (result === 'bank') {
      record.data.cores = Math.min(999, record.data.cores + state.pending)
      record.save()
    } else state.pending = 0
    state.result = result
    state.phase = 'done'
  }
  return {
    state,
    // The arena already holds the first wave when the hunt begins.
    begin() {
      if (state.phase !== 'ready') return
      record.data.runs++
      record.save()
      state.phase = 'wave'
    },
    // Later steps return the [kind, x, z] list to spawn, if any.
    cleared() {
      if (state.phase === 'wave') {
        state.phase = 'boss'
        return [['elder', 0, 1714]]
      }
      if (state.phase === 'boss') {
        state.phase = 'choice'
        state.pending = 1
      } else if (state.phase === 'enraged') {
        state.pending = 2
        finish('bank')
      }
      return []
    },
    stay() {
      if (state.phase !== 'choice') return []
      state.phase = 'enraged'
      return [
        ['charger', -3, 1706],
        ['bell', 3, 1708],
        ['charger', 2, 1712],
        ['elder', 0, 1716],
      ]
    },
    kill(boss) {
      const xp = boss ? reward.boss : reward.mob
      state.earned += xp
      record.gain(xp)
    },
    bank() {
      if (state.phase === 'choice') finish('bank')
    },
    die: () => finish('die'),
    leave: () => finish('leave'),
  }
}
