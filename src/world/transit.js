import { clamp } from '../core/math.js'
export const onRail = (p) => p.z >= 400
export const platform = {
  x: 0,
  z: 271,
  name: 'Ga Mưa',
  action: 'Mở cửa · Ga Mưa',
}
export const back = { x: 0, z: 480, name: 'Kho 47', action: 'Về Kho 47' }
export const relay = {
  x: 0,
  z: 514,
  name: 'Tủ điện',
  action: 'Khởi động máy bơm',
}
export function stationBounds(p) {
  p.x = clamp(p.x, -6.3, 6.3)
  p.z = clamp(p.z, 479.6, 515)
  p.y = -4.8
}
export function coreDrop(p) {
  return {
    x: Number.isFinite(p?.x) ? clamp(p.x, -8, 8) : 0,
    z: Number.isFinite(p?.z) ? clamp(p.z, 242, 270) : 266,
    name: 'Lõi Giám kho',
    action: 'Nhặt lõi và tiếp tế',
  }
}
export function restoreTransit(s, data) {
  s.core = s.depotClear && data.core === true
  s.drop = s.depotClear && !s.core ? coreDrop(data.drop) : null
  s.railClear = s.core && data.railClear === true
  s.pumped = s.railClear && data.pumped === true
}
export function takeCore(s) {
  if (!s.drop || s.core) return
  s.core = true
  s.drop = null
  const a = s.stock
  a.reserve = Math.min(90, a.reserve + 30)
  a.arrows = Math.min(18, a.arrows + 6)
  a.mana = 100
  return 'Lõi Giám kho · Hồi đầy mana và bổ sung đạn, tên'
}
