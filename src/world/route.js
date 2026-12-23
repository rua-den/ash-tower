import { clamp } from '../core/math.js'
import { bounds } from './roof.js'
export const ground = (z) => -clamp((z - 12) / 8, 0, 1) * 4.8
export const items = [
  { id: 'water', name: 'Nước sạch', x: 1.5, z: 23, color: 0x50d9e8 },
  { id: 'tin', name: 'Đồ hộp', x: -1.6, z: 30, color: 0xffbc54 },
  { id: 'kit', name: 'Hộp cứu thương', x: 0.1, z: 39, color: 0xf66448 },
  { id: 'cell', name: 'Pin dự phòng', x: -1.4, z: 41, color: 0xa0ce77 },
]
export const key = 'ash-tower.route.v05'
export const stairs = { x: 0, z: 11.4, name: 'Cửa xuống hẻm' },
  base = { x: 2.8, z: 8.7, name: 'Kho trú ẩn' }
export const distance = (p, o) => Math.hypot(p.x - o.x, p.z - o.z)
export function route(storage) {
  let data = {}
  try {
    data = JSON.parse(storage.getItem(key)) || {}
  } catch {
    data = {}
  }
  const clean = (a) =>
    items.filter((i) => Array.isArray(a) && a.includes(i.id)).map((i) => i.id)
  const stash = clean(data.stash),
    bag = clean(data.bag)
      .filter((id) => !stash.includes(id))
      .slice(0, 3)
  const state = {
    stash,
    bag,
    clear: data.clear === true,
    open: data.open === true && data.clear === true,
    saved: true,
  }
  const available = () =>
    items.filter((i) => !bag.includes(i.id) && !stash.includes(i.id))
  function save(p) {
    state.spawn = { x: p.x, z: p.z }
    try {
      storage.setItem(key, JSON.stringify(state))
      state.saved = true
    } catch {
      state.saved = false
    }
  }
  function target(p) {
    if (!state.clear) return null
    if (!state.open) return stairs
    if (!available().length && !bag.length) return null
    if (bag.length && (p.z < 12 || bag.length === 3 || !available().length))
      return base
    return (
      available().sort((a, b) => distance(p, a) - distance(p, b))[0] || base
    )
  }
  function nearby(p) {
    if (!state.clear) return null
    if (!state.open && distance(p, stairs) < 2.65) return stairs
    if (!state.open) return null
    if (bag.length && distance(p, base) < 2.25) return base
    return available().find((i) => distance(p, i) < 2.45) ?? null
  }
  function use(p) {
    const o = nearby(p)
    if (!o) return ''
    let msg
    if (o === stairs) {
      state.open = true
      msg = 'Đã mở cửa • Đi xuống cầu thang'
    } else if (o === base) {
      stash.push(...bag.splice(0))
      msg = stash.length >= 3 ? 'Đã tiếp tế cho nơi trú ẩn' : 'Đã cất vật tư'
    } else if (bag.length === 3) return 'Ba lô đầy • Về kho để cất đồ'
    else {
      bag.push(o.id)
      msg = '+ ' + o.name
    }
    save(p)
    return msg
  }
  if (
    state.clear &&
    Number.isFinite(data.spawn?.x) &&
    Number.isFinite(data.spawn?.z)
  )
    state.spawn = data.spawn
  return { state, save, nearby, target, use, available }
}
// Walkable floor, landing and shop walls. Hero positions stay in one continuous space.
export function constrain(p, prev, open) {
  if (!open) {
    p.y = 0
    bounds({ p })
    return
  }
  if (prev.z < 11.45 && Math.abs(prev.x) > 1.32 && p.z > 11.44) p.z = 11.44
  if (prev.z > 20.5 && Math.abs(prev.x) > 1.32 && p.z < 20.51) p.z = 20.51
  if (p.z <= 11.44) {
    p.y = 0
    bounds({ p })
    return
  }
  p.z = Math.min(42.2, p.z)
  if (p.z < 20.51) p.x = clamp(p.x, -1.32, 1.32)
  else if (p.z > 35.42 && p.z < 36.55) p.x = clamp(p.x, -1.46, 1.46)
  else
    p.x = clamp(p.x, p.z >= 36.55 ? -2.44 : -3.04, p.z >= 36.55 ? 2.44 : 3.04)
  if (Math.abs(prev.x) > 1.46) {
    if (prev.z <= 35.42 && p.z > 35.42) {
      p.z = 35.42
      p.x = prev.x
    }
    if (prev.z >= 36.55 && p.z < 36.55) {
      p.z = 36.55
      p.x = prev.x
    }
  }
  p.y = ground(p.z)
}
