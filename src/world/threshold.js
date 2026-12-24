import { clamp } from '../core/math.js'
export const atGate = (p) => p.z >= 1080
export const inTower = (p) => p.z >= 1320
export const frozen = p => p.z >= 2280
export const liftGate = {x:0,z:2183,name:'Cầu Băng',action:'Lên tầng 5'}
export const backForge = {x:0,z:2400,name:'Lò Nhật Hỏa',action:'Xuống tầng 4'}
export const crystal = {x:0,z:2423,name:'Băng tâm',action:'Phá phong ấn'}
export function emberDrop(p) {
  return {
    x: Number.isFinite(p?.x) ? clamp(p.x,-5,5) : 0,
    z: Number.isFinite(p?.z) ? clamp(p.z,2164,2179) : 2179,
    name:'Hồng Tâm', action:'Nhặt Hồng Tâm'
  }
}
export const solar = p => p.z >= 2040
export const rise = {x:0,z:1943,name:'Lò Nhật Hỏa',action:'Lên tầng 4'}
export const retreat = {x:0,z:2160,name:'Đài Tinh Tú',action:'Xuống tầng 3'}
export const forge = {x:0,z:2183,name:'Lò Nhật Hỏa',action:'Nhóm lửa'}
export function novaDrop(p) {
  return {
    x: Number.isFinite(p?.x) ? clamp(p.x,-5,5) : 0,
    z: Number.isFinite(p?.z) ? clamp(p.z,1924,1939) : 1939,
    name:'Nhật Thực', action:'Nhặt Nhật Thực'
  }
}
export const summit = p => p.z >= 1800
export const climb = {x: 0, z: 1703, name: 'Đài Tinh Tú', action: 'Lên tầng 3'}
export const down = {x: 0, z: 1920, name: 'Hành Lang Ngọc', action: 'Xuống tầng 2'}
export const astrolabe = {x: 0, z: 1943, name: 'Tinh bàn', action: 'Xoay tinh bàn'}
export function shardDrop(p) {
  return {
    x: Number.isFinite(p?.x) ? clamp(p.x, -5, 5) : 0,
    z: Number.isFinite(p?.z) ? clamp(p.z, 1684, 1699) : 1699,
    name: 'Tinh Tú', action: 'Nhặt Tinh Tú'
  }
}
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
  // Old saves with a lit pillar can ascend immediately. An unlit hall still needs its boss.
  s.jadeWave = s.lit && (data.jadeWave === true || data.jadeClear === true)
  s.jadeClear = s.jadeWave && data.jadeClear === true &&
    (data.jadeWave === true || data.prism === true)
  if (s.jadeClear && Array.isArray(data.gear) && data.gear.includes('shard')) {
    s.gear.push('shard')
    if (data.weapon === 'shard') s.weapon = 'shard'
  }
  s.shardDrop = s.jadeClear && !s.gear.includes('shard') ? shardDrop(data.shardDrop) : null
  s.prism = s.jadeClear && data.prism === true
  s.starWave = s.prism && (data.starWave === true || data.starClear === true)
  s.starClear = s.starWave && data.starClear === true &&
    (data.starWave === true || data.aligned === true)
  if (s.starClear && Array.isArray(data.gear) && data.gear.includes('nova')) {
    s.gear.push('nova')
    if (data.weapon === 'nova') s.weapon = 'nova'
  }
  s.novaDrop = s.starClear && !s.gear.includes('nova') ? novaDrop(data.novaDrop) : null
  s.aligned = s.starClear && data.aligned === true
  s.forgeWave = s.aligned && (data.forgeWave === true || data.forgeClear === true)
  s.forgeClear = s.forgeWave && data.forgeClear === true &&
    (data.forgeWave === true || data.fire === true)
  if (s.forgeClear && Array.isArray(data.gear) && data.gear.includes('ember')) {
    s.gear.push('ember')
    if (data.weapon === 'ember') s.weapon = 'ember'
  }
  s.emberDrop = s.forgeClear && !s.gear.includes('ember') ? emberDrop(data.emberDrop) : null
  s.fire = s.forgeClear && data.fire === true
  s.iceClear = s.fire && data.iceClear === true
  s.thawed = s.iceClear && data.thawed === true
}
export function towerBounds(p) {
  const inner = inTower(p)
  p.x = clamp(p.x, inner ? -5.6 : -7, inner ? 5.6 : 7)
  p.z = frozen(p) ? clamp(p.z,2399.6,2424) : solar(p) ? clamp(p.z,2159.6,2184) : summit(p) ? clamp(p.z, 1919.6, 1944) : upstairs(p) ? clamp(p.z, 1679.6, 1704) : clamp(p.z, inner ? 1439.6 : 1199.6, inner ? 1464 : 1236)
  p.y = -4.8
}
