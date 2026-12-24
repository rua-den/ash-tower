import {
  frozen, liftGate, backForge, crystal, emberDrop,
  solar, rise, retreat, forge, novaDrop,
  summit, climb, down, astrolabe, shardDrop,
  upstairs, ascend, descend, prism,
  atGate,
  inTower,
  platformExit,
  portal,
  lobbyExit,
  seal,
  arrive,
  flareDrop,
} from './threshold.js'
import { aboard, trainDoor, returnDoor, cab, lanceDrop } from './transit.js'
import { underground, hatch, surface, breaker, arcDrop } from './transit.js'
import {
  onRail,
  stationBounds,
  restoreTransit,
  takeCore,
  coreDrop,
  platform,
  back,
  relay,
} from './transit.js'
import { restoreCaches } from './cache.js'
import { supplies } from '../combat/loadout.js'
import {
  gate,
  crate,
  exit,
  arsenal,
  inside,
  inventory,
  depotTarget,
  depotBounds,
} from './depot.js'
import { clamp } from '../core/math.js'
import { bounds } from './roof.js'
export const ground = (z) => -clamp((z - 12) / 8, 0, 1) * 4.8
export const items = [
  { id: 'water', name: 'Nước sạch', x: 1.5, z: 23, color: 0x50d9e8 },
  { id: 'tin', name: 'Đồ hộp', x: -1.6, z: 30, color: 0xffbc54 },
  { id: 'kit', name: 'Hộp cứu thương', x: 0.1, z: 39, color: 0xf66448 },
  { id: 'cell', name: 'Pin dự phòng', x: -1.4, z: 41, color: 0xa0ce77 },
]
export const beacon = { x: 0, z: 78, name: 'Trạm tín hiệu' }
export const pier = { x: 0, z: 47, name: 'Bến Đèn' }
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
    ...restoreCaches(data),
    stash,
    bag,
    clear: data.clear === true,
    open: data.open === true && data.clear === true,
    pierClear:
      data.clear === true && data.open === true && data.pierClear === true,
    signal:
      data.pierClear === true &&
      data.signal === true &&
      data.clear === true &&
      data.open === true,
    saved: true,
  }
  inventory(state, data)
  state.stock = supplies(data.stock)
  state.guardsClear =
    state.signal && (state.depotClear || data.guardsClear === true)
  // Saves before the boss update marked the depot clear after wave one.
  if (data.guardsClear === undefined && state.depotClear)
    state.depotClear = false
  restoreTransit(state, data)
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
    if (frozen(p)) return state.thawed ? backForge : state.iceClear ? crystal : null
    if (solar(p)) return state.emberDrop ?? (state.fire ? (state.thawed ? retreat : liftGate) : state.forgeClear ? forge : null)
    if (summit(p)) return state.novaDrop ?? (state.aligned ? (state.fire ? down : rise) : state.starClear ? astrolabe : null)
    if (upstairs(p)) return state.shardDrop ?? (state.prism ? (state.aligned ? descend : climb) : state.jadeClear ? prism : null)
    if (inTower(p))
      return state.lit ? (state.prism ? lobbyExit : ascend) : state.floorClear ? seal : null
    if (atGate(p))
      return state.lit ? platformExit : state.gateClear ? portal : null
    if (aboard(p))
      return (
        state.flareDrop ??
        (state.lit
          ? returnDoor
          : state.departed
            ? arrive
            : state.trainClear
              ? cab
              : null)
      )
    if (underground(p))
      return (
        state.lanceDrop ??
        (state.power
          ? state.lit
            ? surface
            : trainDoor
          : state.tunnelClear
            ? breaker
            : null)
      )
    if (onRail(p))
      return (
        state.arcDrop ??
        (state.pumped
          ? state.lit
            ? back
            : hatch
          : state.railClear
            ? relay
            : null)
      )
    if (inside(p))
      return (
        state.drop ??
        (state.core && !state.lit ? platform : depotTarget(p, state))
      )
    if (p.z > 43) {
      if (state.signal && !state.lit) return gate
      if (!state.pierClear) return p.z > 59 ? pier : null
      return state.signal ? base : beacon
    }
    if (bag.length && distance(p, base) < 2.25) return base
    if (state.stash.length >= 3 && !state.signal) return pier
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
    if (state.signal && distance(p, gate) < 1.9) return gate
    if (frozen(p)) {
      if (distance(p,backForge)<2) return backForge
      return state.iceClear && !state.thawed && distance(p,crystal)<2 ? crystal : null
    }
    if (solar(p)) {
      if (state.emberDrop && distance(p,state.emberDrop)<1.9) return state.emberDrop
      if (state.fire && distance(p,liftGate)<2) return liftGate
      if (distance(p,retreat)<2) return retreat
      return state.forgeClear && !state.fire && distance(p,forge)<2 ? forge : null
    }
    if (summit(p)) {
      if (state.novaDrop && distance(p,state.novaDrop)<1.9) return state.novaDrop
      if (state.aligned && distance(p,rise)<2) return rise
      if (distance(p, down) < 2) return down
      return state.starClear && !state.aligned && distance(p, astrolabe) < 2 ? astrolabe : null
    }
    if (upstairs(p)) {
      if (state.shardDrop && distance(p, state.shardDrop) < 1.9) return state.shardDrop
      if (state.prism && distance(p, climb) < 2) return climb
      if (distance(p, descend) < 2) return descend
      return state.jadeClear && !state.prism && distance(p, prism) < 2 ? prism : null
    }
    if (inTower(p) && state.lit && distance(p, ascend) < 2) return ascend
    if (inTower(p))
      return distance(p, lobbyExit) < 2
        ? lobbyExit
        : state.floorClear && !state.lit && distance(p, seal) < 2
          ? seal
          : null
    if (atGate(p))
      return distance(p, platformExit) < 2
        ? platformExit
        : state.gateClear && distance(p, portal) < 2
          ? portal
          : null
    if (aboard(p) && state.flareDrop && distance(p, state.flareDrop) < 1.85)
      return state.flareDrop
    if (aboard(p) && state.departed && distance(p, arrive) < 1.9) return arrive
    if (aboard(p))
      return distance(p, returnDoor) < 1.8
        ? returnDoor
        : state.trainClear && !state.departed && distance(p, cab) < 1.9
          ? cab
          : null
    if (
      underground(p) &&
      state.lanceDrop &&
      distance(p, state.lanceDrop) < 1.85
    )
      return state.lanceDrop
    if (underground(p) && state.power && distance(p, trainDoor) < 1.6)
      return trainDoor
    if (underground(p))
      return distance(p, surface) < 1.9
        ? surface
        : state.tunnelClear && !state.power && distance(p, breaker) < 2
          ? breaker
          : null
    if (onRail(p) && state.arcDrop && distance(p, state.arcDrop) < 2)
      return state.arcDrop
    if (onRail(p) && state.pumped && distance(p, hatch) < 1.95) return hatch
    if (onRail(p))
      return distance(p, back) < 1.7
        ? back
        : state.railClear && !state.pumped && distance(p, relay) < 2
          ? relay
          : null
    if (inside(p)) {
      if (state.drop && distance(p, state.drop) < 2) return state.drop
      if (state.core && distance(p, platform) < 1.78) return platform
      if (distance(p, crate) < 1.75) return crate
      if (distance(p, exit) < 1.85) return exit
      return (
        arsenal
          .slice(1)
          .find((w) => !state.gear.includes(w.id) && distance(p, w) < 1.72) ??
        null
      )
    }
    if (state.pierClear && !state.signal && distance(p, beacon) < 2.35)
      return beacon
    if (bag.length && distance(p, base) < 2.25) return base
    return available().find((i) => distance(p, i) < 2.45) ?? null
  }
  function use(p) {
    const o = nearby(p)
    if (!o) return ''
    let msg
    if (o === state.drop) msg = takeCore(state)
    else if (o === state.flareDrop) {
      state.flareDrop = null
      state.gear.push('flare')
      state.weapon = 'flare'
      state.stock.mana = 100
      msg = 'Hỏa Liên · 16 mana · Bắn tỏa'
    } else if (
      o === arrive ||
      o === platformExit ||
      o === portal ||
      o === lobbyExit
    ) {
      p.x = 0
      p.y = -4.8
      p.z =
        o === arrive
          ? 1203
          : o === platformExit
            ? 989
            : o === portal
              ? 1443
              : 1232
      msg =
        o === portal
          ? 'Tầng 1 · Điện Chuông'
          : o === platformExit
            ? 'Đã về toa 07'
            : 'Ga Chân Tháp'
    } else if (o === seal) {
      state.lit = true
      if (!state.gear.includes('flare')) state.gear.push('flare')
      state.flareDrop = null
      state.weapon = 'flare'
      state.stock.mana = 100
      msg = 'Nhận Hỏa Liên Ngọc · Tương tác lần nữa để lên tầng 2'
    } else if (o === ascend || o === descend) {
      p.x = 0
      p.y = -4.8
      p.z = o === ascend ? 1683 : 1460
      msg = o === ascend ? 'Tầng 2 · Hành Lang Ngọc' : 'Tầng 1 · Điện Chuông'
    } else if (o === prism) {
      state.prism = true
      msg = 'Trụ đã sáng · Tương tác lần nữa để lên tầng 3'
    } else if (o === state.shardDrop) {
      state.shardDrop = null
      state.gear.push('shard')
      state.weapon = 'shard'
      state.stock.mana = 100
      msg = 'Tinh Tú · Trúng cùng mục tiêu 3 lần để gây 14 sát thương'
    } else if (o === climb || o === down) {
      p.x = 0
      p.y = -4.8
      p.z = o === climb ? 1923 : 1700
      msg = o === climb ? 'Tầng 3 · Đài Tinh Tú' : 'Tầng 2 · Hành Lang Ngọc'
    } else if (o === astrolabe) {
      state.aligned = true
      msg = 'Tinh bàn đã sáng · Chạm lần nữa để lên tầng 4'
    } else if (o === state.novaDrop) {
      state.novaDrop = null
      state.gear.push('nova')
      state.weapon = 'nova'
      state.stock.mana = 100
      msg = 'Nhật Thực · 20 mana · Nổ lan trong 3,5 m'
    } else if (o === rise || o === retreat) {
      p.x = 0
      p.y = -4.8
      p.z = o === rise ? 2163 : 1940
      msg = o === rise ? 'Tầng 4 · Lò Nhật Hỏa' : 'Tầng 3 · Đài Tinh Tú'
    } else if (o === forge) {
      state.fire = true
      msg = 'Lò đã cháy · Chạm lần nữa để lên tầng 5'
    } else if (o === state.emberDrop) {
      state.emberDrop = null
      state.gear.push('ember')
      state.weapon = 'ember'
      state.stock.mana = 100
      msg = 'Hồng Tâm · Bắn trúng hồi tối đa 4 máu'
    } else if (o === liftGate || o === backForge) {
      p.x = 0
      p.y = -4.8
      p.z = o === liftGate ? 2403 : 2180
      msg = o === liftGate ? 'Tầng 5 · Cầu Băng' : 'Tầng 4 · Lò Nhật Hỏa'
    } else if (o === crystal) {
      state.thawed = true
      msg = 'Đã phá phong ấn · Hoàn thành tầng 5'
    } else if (o === state.lanceDrop) {
      state.lanceDrop = null
      state.gear.push('lance')
      state.weapon = 'lance'
      state.stock.mana = 100
      msg = 'Xuyên Tâm · 18 mana · Bắn xuyên hàng quái'
    } else if (o === trainDoor || o === returnDoor) {
      p.x = o === trainDoor ? 0 : 3
      p.z = o === trainDoor ? 963 : 752
      p.y = -4.8
      msg = o === trainDoor ? 'Toa 07 · Né vạch tím' : 'Đã xuống hầm'
    } else if (o === cab) {
      state.departed = true
      msg = 'Tàu đã khởi hành · Chạm lần nữa để xuống ga'
    } else if (o === state.arcDrop) {
      state.arcDrop = null
      state.gear.push('arc')
      state.weapon = 'arc'
      state.stock.mana = 100
      msg = 'Lôi Tuyến · 12 mana mỗi phát · Điện lan'
    } else if (o === hatch || o === surface) {
      p.x = o === hatch ? 0 : -4
      p.z = o === hatch ? 723 : 511
      p.y = -4.8
      msg = o === hatch ? 'Hầm tàu điện · Dọn đường ray' : 'Đã lên Ga Mưa'
    } else if (o === breaker) {
      state.power = true
      msg = 'Đường ray có điện · Lên toa 07'
    } else if (o === platform || o === back) {
      p.x = 0
      p.z = o === platform ? 483 : 268
      p.y = ground(p.z)
      msg = o === platform ? 'Ga Mưa · Tránh vòng độc màu xanh' : 'Đã về Kho 47'
    } else if (o === relay) {
      state.pumped = true
      msg = 'Đã rút nước · Cửa hầm đã mở'
    } else if (o === crate) {
      state.stock.reserve = 90
      state.stock.arrows = 18
      msg = 'Đã tiếp tế • 90 viên dự trữ · 18 tên'
    } else if (o === gate || o === exit) {
      p.x = o === gate ? 0 : 4
      p.z = o === gate ? 243 : 72.7
      p.y = ground(p.z)
      msg =
        o === gate ? 'Kho 47 • Nhặt vũ khí trước khi tiến vào' : 'Đã về Bến Đèn'
    } else if (arsenal.includes(o)) {
      state.gear.push(o.id)
      state.weapon = o.id
      msg = 'Đã trang bị ' + o.name
    } else if (o === beacon) {
      state.signal = true
      msg = 'Đã bật đèn dẫn đường • Bến an toàn'
    } else if (o === stairs) {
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
    state.spawn =
      frozen(data.spawn) && state.aligned && !state.fire
        ? {x:0,z:2163}
        : solar(data.spawn) && state.prism && !state.aligned
        ? {x:0,z:1923}
        : summit(data.spawn) && state.lit && !state.prism
        ? { x: 0, z: 1683 }
        : upstairs(data.spawn) && state.gateClear && !state.lit
        ? { x: 0, z: 1443 }
        : inTower(data.spawn) && state.departed && !state.gateClear
        ? { x: 0, z: 1203 }
        : atGate(data.spawn) && state.power && !state.departed
          ? { x: 0, z: 963 }
          : aboard(data.spawn) && state.pumped && !state.power
            ? { x: 0, z: 723 }
            : underground(data.spawn) && state.core && !state.pumped
              ? { x: 0, z: 483 }
              : onRail(data.spawn) && !state.core
                ? { x: 0, z: state.signal ? 243 : 7 }
                : !state.signal && inside(data.spawn)
                  ? { x: 0, z: 45 }
                  : data.spawn
  function equip(id, p) {
    if (!state.gear.includes(id)) return false
    state.weapon = id
    save(p)
    return true
  }
  function defeatWarden(p, where) {
    if (!state.guardsClear || state.depotClear) return
    state.depotClear = true
    state.drop = coreDrop(where)
    save(p)
  }
  function defeatConductor(p, where) {
    if (!state.waveClear || state.railClear) return
    state.railClear = true
    state.arcDrop = arcDrop(where)
    save(p)
  }
  function defeatBull(p, where) {
    if (!state.tunnelWave || state.tunnelClear) return
    state.tunnelClear = true
    state.lanceDrop = lanceDrop(where)
    save(p)
  }
  function defeatInspector(p, where) {
    if (!state.trainWave || state.trainClear) return
    state.trainClear = true
    state.flareDrop = flareDrop(where)
    save(p)
  }
  function defeatJade(p, where) {
    if (!state.jadeWave || state.jadeClear) return
    state.jadeClear = true
    state.shardDrop = shardDrop(where)
    save(p)
  }
  function defeatOracle(p, where) {
    if (!state.starWave || state.starClear) return
    state.starClear = true
    state.novaDrop = novaDrop(where)
    save(p)
  }
  function defeatSmith(p, where) {
    if (!state.forgeWave || state.forgeClear) return
    state.forgeClear = true
    state.emberDrop = emberDrop(where)
    save(p)
  }
  return {
    defeatSmith,
    defeatOracle,
    defeatJade,
    defeatInspector,
    defeatBull,
    defeatConductor,
    state,
    save,
    nearby,
    target,
    use,
    available,
    equip,
    defeatWarden,
  }
}
// Walkable floor, landing and shop walls. Hero positions stay in one continuous space.
export function constrain(p, prev, open) {
  if (open && onRail(p)) return stationBounds(p)
  if (open && inside(p)) {
    depotBounds(p)
    return
  }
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
  // Narrow openings stop lateral shortcuts without snapping a player
  // walking diagonally along a waterfront railing into the centre lane.
  if (p.z >= 42.2 || prev.z >= 42.2) {
    for (const [lo, hi, width] of [
      [42.2, 43.8, 1.49],
      [58.6, 68.4, 1.73],
    ]) {
      if (Math.abs(prev.x) > width) {
        if (prev.z <= lo && p.z > lo) p.z = lo
        if (prev.z >= hi && p.z < hi) p.z = hi
      }
    }
    if (p.z >= 42.2) {
      p.z = Math.min(78.45, p.z)
      const limit =
        p.z <= 42.2
          ? 2.44
          : p.z < 43.8
            ? 1.49
            : p.z <= 58.6
              ? 7.53
              : p.z < 68.4
                ? 1.73
                : 5.53
      p.x = clamp(p.x, -limit, limit)
      p.y = ground(p.z)
      return
    }
  }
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
