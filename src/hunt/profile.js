// The hunter's record between runs. Kept apart from the campaign save.
export const huntKey = 'ash-tower.hunt.v1'
export const upgradable = ['sword', 'bow', 'ak', 'book']
export const maxUpgrade = 3

export function profile(storage) {
  let data
  try {
    data = JSON.parse(storage?.getItem(huntKey))
  } catch {}
  const count = (v, max) =>
    Number.isSafeInteger(v) ? Math.max(0, Math.min(max, v)) : 0
  const p = {
    v: 1,
    level: Math.max(1, count(data?.level, 99)),
    xp: count(data?.xp, 1e6),
    points: count(data?.points, 999),
    cong: count(data?.cong, 99),
    ben: count(data?.ben, 99),
    cores: count(data?.cores, 999),
    runs: count(data?.runs, 1e6),
    upgrades: Object.fromEntries(
      upgradable.map((id) => [id, count(data?.upgrades?.[id], maxUpgrade)]),
    ),
  }
  let saved = true
  function save() {
    try {
      storage.setItem(huntKey, JSON.stringify(p))
      saved = true
    } catch {
      saved = false
    }
  }
  const need = () => 50 * p.level
  return {
    data: p,
    save,
    need,
    get saved() {
      return saved
    },
    gain(xp) {
      p.xp += xp
      while (p.level < 99 && p.xp >= need()) {
        p.xp -= need()
        p.level++
        p.points += 2
      }
      save()
    },
    spend(stat) {
      if (!p.points || (stat !== 'cong' && stat !== 'ben')) return false
      p.points--
      p[stat]++
      save()
      return true
    },
    upgrade(id) {
      if (!p.cores || !upgradable.includes(id) || p.upgrades[id] >= maxUpgrade)
        return false
      p.cores--
      p.upgrades[id]++
      save()
      return true
    },
    maxHp: () => 100 + 10 * p.ben,
    // Công lifts every weapon. A forged level lifts one, and the sword's
    // level also covers its spin and its bolt.
    scale(weapon) {
      const id = weapon === 'spin' || weapon === 'beam' ? 'sword' : weapon
      return (1 + 0.08 * p.cong) * (1 + 0.15 * (p.upgrades[id] || 0))
    },
  }
}
