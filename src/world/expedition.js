// Campaign progress only; enemy animation and camera state are never serialized.
import { clamp } from '../core/math.js'
export const zones = {
  hall: 1440,
  forest: 1680,
  crown: 1920,
}
export const region = (p) =>
  p.z >= 1800 ? 'crown' : p.z >= 1560 ? 'forest' : p.z >= 1320 ? 'hall' : null
const point = (x, z, name, action) => ({ x, z, name, action })
export const relic = point(-2.9, 1461.9, 'Âm Xoa', 'Nhặt Âm Xoa')
export const stair = point(3.5, 1462, 'Rừng Chìm', 'Qua khe ấn · Tầng 2')
export const camp = point(0, 1681.4, 'Trạm kéo cáp', 'Rút về kho trú ẩn')
export const kiln = point(-4.6, 1685.4, 'Lò dịch tinh', 'Rèn lõi · Thức tỉnh')
export const rest = point(4.6, 1685.4, 'Lều dã chiến', 'Nghỉ sang ngày')
export const core = point(0, 1720, 'Hạt cổ thụ', 'Thu chiến lợi phẩm')
export const bridge = point(-3.8, 1719, 'Đài Quan Trắc', 'Lên tầng 3')
export const backwoods = point(0, 1921, 'Rừng Chìm', 'Về trại rừng')
export const keystone = point(0, 1947, 'Trụ trấn tầng', 'Ổn định vết nứt')
export const shortcut = point(-2.6, 8.7, 'Cáp tháp', 'Đi thẳng về trại rừng')
export const eco = [
  {
    id: 'dry',
    name: 'Hẻm nhà ống · Mùa khô',
    loot: 'Hổ phách',
    tint: 0xc38952,
    cover: 'Núp dưới mái hiên phía tây để cắt tiếng động.',
  },
  {
    id: 'wet',
    name: 'Hẻm ven kênh · Mùa lũ',
    loot: 'Ngọc triều',
    tint: 0x60c8d1,
    cover: 'Đi trên cầu ván phía đông; tránh vùng nước sâu.',
  },
  {
    id: 'spore',
    name: 'Chung cư · Bào Tử Đen',
    loot: 'Sợi nguyệt',
    tint: 0xbd9cf0,
    cover: 'Phá ổ tím ở cầu thang để chặn bào tử.',
  },
]
export const habitat = (x) => eco[(x.day - 1) % eco.length]
export const shelter = (p, id) =>
  id === 'dry'
    ? p.x < -3.1 && p.z >= 1691 && p.z <= 1711
    : id === 'wet'
      ? p.x > 2.8 && p.z >= 1691 && p.z <= 1711
      : false
const n = (v, max) => (Number.isSafeInteger(v) ? clamp(v, 0, max) : 0)
export function restore(s, data = {}) {
  const raw = (s.lit && data.expedition) || {}
  const x = (s.expedition = {
    cantor: raw.cantor === true,
    day: Math.max(1, n(raw.day, 999999)),
    hunt: !!raw.hunt,
    guardian: !!raw.guardian,
    gathered: !!raw.gathered,
    trophies: Array.from({ length: 3 }, (_, i) => n(raw.trophies?.[i], 999)),
    cores: n(raw.cores, 999),
    forged: raw.forged === true,
    mastery: n(raw.mastery, 12),
    awakened: raw.awakened === true,
    summit: raw.summit === true,
    sealed: raw.sealed === true,
    surge: n(raw.surge, 999999),
    source: raw.source === true,
  })
  if (x.cantor && Array.isArray(data.gear) && data.gear.includes('chime')) {
    s.gear.push('chime')
    if (data.weapon === 'chime') s.weapon = 'chime'
  }
  if (!x.cantor || !s.gear.includes('chime'))
    Object.assign(x, {
      day: 1,
      hunt: false,
      guardian: false,
      gathered: false,
      trophies: [0, 0, 0],
      cores: 0,
      forged: false,
      mastery: 0,
      awakened: false,
      summit: false,
      sealed: false,
      surge: 0,
      source: false,
    })
  x.guardian &&= x.hunt
  x.gathered &&= x.guardian
  x.awakened &&= x.forged && x.mastery >= 3
  x.summit &&= x.awakened
  x.sealed &&= x.summit
  x.surge = Math.min(x.surge, Math.floor(x.day / 7))
}
// Meet checkpoints through the actual encounter; never grant a reward from an empty room.
export function resolveEncounter(x, id, pack) {
  if (!pack.length || pack.some((m) => m.hp > 0)) return ''
  if (id === 6 && !x.cantor && pack.some((m) => m.kind === 'cantor')) {
    x.cantor = true
    return 'cantor'
  }
  if (id === 7) {
    if (!x.hunt) {
      x.hunt = true
      return 'hunt'
    }
    if (!x.guardian && pack.some((m) => m.kind === 'elder')) {
      x.guardian = true
      return 'guardian'
    }
  }
  if (id === 8 && pack.some((m) => m.kind === 'rift')) {
    if (isSurge(x)) {
      x.surge = Math.floor(x.day / 7)
      x.cores = Math.min(999, x.cores + 1)
      return 'surge'
    }
    if (!x.summit) {
      x.summit = true
      return 'summit'
    }
  }
  return ''
}
export function respawnZ(id) {
  return { 3: 723, 4: 963, 5: 1203, 6: 1443, 7: 1683, 8: 1923 }[id] || 483
}
export const isSurge = (x) =>
  x.sealed && x.day % 7 === 0 && x.surge < Math.floor(x.day / 7)
export function awaken(x) {
  if (x.forged && x.mastery >= 3) x.awakened = true
}
export function practiceHit(x) {
  if (x.mastery < 12) x.mastery++
  awaken(x)
}
export function legalSpawn(s, p) {
  if (region(p) === 'crown' && !s.expedition.awakened)
    return legalSpawn(s, { x: 0, z: 1683 })
  if (region(p) === 'forest' && !(s.lit && s.gear.includes('chime')))
    return {
      x: 0,
      z: s.gateClear
        ? 1443
        : s.departed
          ? 1203
          : s.power
            ? 963
            : s.pumped
              ? 723
              : s.core
                ? 483
                : s.signal
                  ? 243
                  : 7,
    }
  return p
}
export function bounds(p) {
  const y = region(p) === 'crown' ? 1920 : 1680
  p.x = clamp(p.x, -6.7, 6.7)
  p.z = clamp(p.z, y - 0.4, y + (y === 1920 ? 29 : 42))
  p.y = -4.8
}
export function closeActions(s, p) {
  const x = s.expedition,
    h = region(p)
  if (h === 'hall' && s.lit)
    return !x.cantor ? [] : s.gear.includes('chime') ? [stair] : [relic]
  if (h === 'forest')
    return [
      camp,
      kiln,
      rest,
      ...(x.guardian && !x.gathered ? [core] : []),
      ...(x.awakened ? [bridge] : []),
    ]
  if (h === 'crown')
    return [backwoods, ...(x.summit && !x.sealed ? [keystone] : [])]
  return s.gear.includes('chime') && p.z < 12 ? [shortcut] : []
}
export function currentTarget(s, p) {
  const x = s.expedition,
    h = region(p)
  if (h === 'hall' && s.lit && x.cantor)
    return s.gear.includes('chime') ? stair : relic
  if (h === 'forest')
    return x.guardian && !x.gathered
      ? core
      : x.awakened
        ? bridge
        : x.gathered
          ? kiln
          : null
  if (h === 'crown') return x.sealed ? backwoods : x.summit ? keystone : null
}
export function useExp(s, p, o) {
  const x = s.expedition
  const go = (z, x = 0) => Object.assign(p, { x, y: -4.8, z })
  if (o === relic) {
    if (!x.cantor || s.gear.includes('chime')) return ''
    s.gear.push('chime')
    s.weapon = 'chime'
    s.stock.mana = 100
    return 'Âm Xoa · Nhấn 8 · Cộng hưởng ký hiệu'
  }
  if (o === stair || o === shortcut) {
    go(1683)
    return 'Tầng 2 · Rừng Chìm · ' + habitat(x).name
  }
  if (o === camp) {
    go(8.5, 0)
    p.y = 0
    return 'Đã rút về kho an toàn · Chiến lợi phẩm được giữ'
  }
  if (o === core) {
    if (!x.guardian || x.gathered) return ''
    x.gathered = true
    x.cores = Math.min(999, x.cores + 1)
    const i = (x.day - 1) % 3
    x.trophies[i] = Math.min(999, x.trophies[i] + 1)
    return '+1 lõi và ' + habitat(x).loot + ' · Trở về lò rèn'
  }
  if (o === kiln) {
    if (x.forged)
      return x.awakened
        ? 'Âm Xoa đã thức tỉnh · Đường lên đài đã mở'
        : 'Cần 3 lần đánh trúng với Âm Xoa để thức tỉnh'
    if (!x.cores) return 'Cần một lõi cổ thụ để rèn'
    x.cores--
    x.forged = true
    awaken(x)
    return x.awakened
      ? 'Rèn thành công · Đã thức tỉnh'
      : 'Đã rèn Âm Xoa +1 · Đánh trúng 3 lần để thức tỉnh'
  }
  if (o === rest) {
    if (!x.gathered)
      return 'Chưa thể nghỉ · Hoàn tất chuyến săn hoặc rút về kho'
    if (isSurge(x)) return 'Đài đang vỡ tầng · Lên đài khép vết nứt trước'
    x.day = Math.min(999999, x.day + 1)
    Object.assign(x, {
      hunt: false,
      guardian: false,
      gathered: false,
      source: false,
    })
    go(1683)
    return 'Ngày ' + x.day + ' · ' + habitat(x).name
  }
  if (o === bridge) {
    go(1923)
    return 'Tầng 3 · Đài Quan Trắc'
  }
  if (o === backwoods) {
    go(1683)
    return 'Trở về trại rừng'
  }
  if (o === keystone) {
    x.sealed = true
    return 'Trụ đã ổn định · Vỡ tầng lặp mỗi bảy ngày trong game'
  }
  return ''
}
export const chime = {
  id: 'chime',
  name: 'Âm Xoa',
  label: 'Cộng hưởng',
  range: 25,
  delay: 0.63,
  color: 0x84ffcb,
  damage: 8,
}
export const CANTOR_HP = 72,
  TREE_HP = 68
export const trials = [
  'boss-chuong',
  'tang-2',
  'kenh-ngap',
  'bao-tu',
  'tang-3',
  'vo-tang',
]
export function trialState(id) {
  const crown = ['tang-3', 'vo-tang'].includes(id),
    forest = id !== 'boss-chuong'
  return {
    clear: true,
    open: true,
    pierClear: true,
    signal: true,
    guardsClear: true,
    depotClear: true,
    core: true,
    waveClear: true,
    railClear: true,
    pumped: true,
    tunnelWave: true,
    tunnelClear: true,
    power: true,
    trainWave: true,
    trainClear: true,
    departed: true,
    gateClear: true,
    floorClear: true,
    lit: true,
    gear: [
      'sword',
      'book',
      'bow',
      'ak',
      'arc',
      'lance',
      'flare',
      ...(forest ? ['chime'] : []),
    ],
    weapon: forest ? 'chime' : 'flare',
    expedition: {
      cantor: forest,
      day:
        id === 'kenh-ngap' ? 2 : id === 'bao-tu' ? 3 : id === 'vo-tang' ? 7 : 1,
      forged: crown,
      awakened: crown,
      mastery: crown ? 3 : 0,
      summit: id === 'vo-tang',
      sealed: id === 'vo-tang',
    },
    spawn: { x: 0, z: crown ? 1923 : forest ? 1683 : 1443 },
  }
}
