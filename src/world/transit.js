import { restoreTower, atGate, towerBounds } from './threshold.js'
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
  if (atGate(p)) return towerBounds(p)
  if (aboard(p)) {
    p.x = clamp(p.x, -1.85, 1.85)
    p.z = clamp(p.z, 959.6, 993)
    p.y = -4.8
    return
  }
  if (underground(p)) {
    p.x = clamp(p.x, -3.8, 3.8)
    p.z = clamp(p.z, 719.6, 756)
    p.y = -4.8
    return
  }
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
  s.waveClear = s.core && (data.waveClear === true || data.railClear === true)
  s.railClear =
    s.waveClear &&
    data.railClear === true &&
    (data.waveClear === true || data.pumped === true)
  s.pumped = s.railClear && data.pumped === true
  if (s.railClear && Array.isArray(data.gear) && data.gear.includes('arc')) {
    s.gear.push('arc')
    if (data.weapon === 'arc') s.weapon = 'arc'
  }
  s.arcDrop =
    s.railClear && !s.gear.includes('arc') ? arcDrop(data.arcDrop) : null
  s.tunnelWave =
    s.pumped && (data.tunnelWave === true || data.tunnelClear === true)
  s.tunnelClear =
    s.tunnelWave &&
    data.tunnelClear === true &&
    (data.tunnelWave === true || data.power === true)
  if (
    s.tunnelClear &&
    Array.isArray(data.gear) &&
    data.gear.includes('lance')
  ) {
    s.gear.push('lance')
    if (data.weapon === 'lance') s.weapon = 'lance'
  }
  s.lanceDrop =
    s.tunnelClear && !s.gear.includes('lance')
      ? lanceDrop(data.lanceDrop)
      : null
  s.power = s.tunnelClear && data.power === true
  restoreTower(s, data)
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
export const underground = (p) => p.z >= 600
export const hatch = {
  x: -4,
  z: 514,
  name: 'Hầm tàu điện',
  action: 'Xuống hầm tàu điện',
}
export const surface = { x: 0, z: 720, name: 'Ga Mưa', action: 'Lên Ga Mưa' }
export const breaker = {
  x: 0,
  z: 755,
  name: 'Cầu dao',
  action: 'Cấp điện đường ray',
}
export function arcDrop(p) {
  return {
    x: Number.isFinite(p?.x) ? clamp(p.x, -5.8, 5.8) : 0,
    z: Number.isFinite(p?.z) ? clamp(p.z, 483, 511) : 510,
    name: 'Lôi Tuyến',
    action: 'Nhặt Lôi Tuyến',
  }
}
export const aboard = (p) => p.z >= 840
export const trainDoor = { x: 3, z: 755, name: 'Toa 07', action: 'Lên tàu' }
export const returnDoor = {
  x: 0,
  z: 960,
  name: 'Hầm tàu điện',
  action: 'Xuống tàu',
}
export const cab = { x: 0, z: 992, name: 'Buồng lái', action: 'Khởi hành' }
export function lanceDrop(p) {
  return {
    x: Number.isFinite(p?.x) ? clamp(p.x, -3.5, 3.5) : 0,
    z: Number.isFinite(p?.z) ? clamp(p.z, 723, 752) : 751,
    name: 'Xuyên Tâm',
    action: 'Nhặt Xuyên Tâm',
  }
}
