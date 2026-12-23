import { clamp } from '../core/math.js'

export const crate = {
  x: 5.8,
  z: 248,
  name: 'Thùng đạn',
  action: 'Tiếp đạn và tên',
}
export const gate = { name: 'Kho 47', action: 'Vào Kho 47', x: 4, z: 75 }
export const exit = { name: 'Bến Đèn', action: 'Về Bến Đèn', x: 0, z: 240 }
export const arsenal = [
  { id: 'sword', name: 'Kiếm', label: 'Chém' },
  {
    id: 'book',
    name: 'Sách phép',
    label: 'Ấn lửa',
    delay: 1.45,
    range: 18,
    damage: 2,
    color: 0xff7d45,
    x: 3,
    z: 246,
  },
  {
    id: 'bow',
    name: 'Cung',
    label: 'Bắn tên',
    delay: 0.79,
    range: 32,
    damage: 3,
    color: 0x64ffc8,
    x: 0,
    z: 247,
  },
  {
    id: 'ak',
    name: 'AK047',
    label: 'Bắn',
    delay: 0.145,
    range: 24,
    damage: 1,
    color: 0xffdf89,
    x: -3,
    z: 246,
  },
]
export const inside = (p) => p.z > 200 && p.z < 400
export function depotBounds(p) {
  p.z = clamp(p.z, 239.5, 272)
  p.x = clamp(p.x, -9, 9)
  p.y = -4.8
}
export function inventory(state, data) {
  state.gear = arsenal
    .filter(
      (w) =>
        w.id === 'sword' ||
        (state.signal && Array.isArray(data.gear) && data.gear.includes(w.id)),
    )
    .map((w) => w.id)
  state.weapon = state.gear.includes(data.weapon) ? data.weapon : 'sword'
  state.depotClear = state.signal && data.depotClear === true
}
export function depotTarget(p, s) {
  const loot = arsenal.slice(1).filter((w) => !s.gear.includes(w.id))
  const dist = (w) => Math.hypot(p.x - w.x, p.z - w.z)
  return (
    loot.sort((a, b) => dist(a) - dist(b))[0] ?? (s.depotClear ? exit : null)
  )
}
