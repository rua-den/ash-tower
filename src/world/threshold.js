import { clamp } from '../core/math.js'
export const atGate = (p) => p.z >= 1080
export const inTower = (p) => p.z >= 1320
export const upstairs = p => p.z >= 1560
export const ascend = { x: 0, z: 1463, name: 'Hành Lang Ngọc', action: 'Lên tầng 2' }
export const descend = { x: 0, z: 1680, name: 'Điện Chuông', action: 'Xuống tầng 1' }
export const prism = { x: 0, z: 1703, name: 'Trụ ngọc', action: 'Kích hoạt trụ' }
export const platformExit = {
  x: 0,
  z: 1200,
  name: 'Toa 07',
  action: 'Trở lại toa 07',
}
export const portal = { x: 0, z: 1235, name: 'Cổng tháp', action: 'Vào tầng 1' }
export const lobbyExit = {
  x: 0,
  z: 1440,
  name: 'Ga Chân Tháp',
  action: 'Ra sân ga',
}
export const seal = { x: 0, z: 1463, name: 'Ấn tầng 1', action: 'Thắp ấn' }
export const arrive = {
  x: 0,
  z: 992,
  name: 'Ga Chân Tháp',
  action: 'Xuống Ga Chân Tháp',
}
export function flareDrop(p) {
  return {
    x: Number.isFinite(p?.x) ? clamp(p.x, -1.63, 1.63) : 0,
    z: Number.isFinite(p?.z) ? clamp(p.z, 963, 989) : 988,
    name: 'Hỏa Liên',
    action: 'Nhặt Hỏa Liên',
  }
}
export function restoreTower(s, data) {
  s.trainWave = s.power && (data.trainWave === true || data.trainClear === true)
  s.trainClear =
    s.trainWave &&
    data.trainClear === true &&
    (data.trainWave === true || data.departed === true)
  s.departed = s.trainClear && data.departed === true
  if (s.trainClear && Array.isArray(data.gear) && data.gear.includes('flare')) {
    s.gear.push('flare')
    if (data.weapon === 'flare') s.weapon = 'flare'
  }
  s.flareDrop =
    s.trainClear && !s.gear.includes('flare') ? flareDrop(data.flareDrop) : null
  s.gateClear = s.departed && data.gateClear === true
  s.floorClear = s.gateClear && data.floorClear === true
  s.guardWave = s.floorClear || (s.gateClear && data.guardWave === true)
  s.lit = s.floorClear && data.lit === true
  if (s.lit && !s.gear.includes('flare')) s.gear.push('flare')
  if (s.lit) s.flareDrop = null
  s.jadeClear = s.lit && data.jadeClear === true
  s.prism = s.jadeClear && data.prism === true
}
export function towerBounds(p) {
  const inner = inTower(p)
  p.x = clamp(p.x, inner ? -5.6 : -7, inner ? 5.6 : 7)
  p.z = upstairs(p) ? clamp(p.z, 1679.6, 1704) : clamp(p.z, inner ? 1439.6 : 1199.6, inner ? 1464 : 1236)
  p.y = -4.8
}
