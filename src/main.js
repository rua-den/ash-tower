import {
  region,
  habitat,
  trials,
  trialState,
  chime,
  resolveEncounter,
  respawnZ,
  isSurge,
  practiceHit,
} from './world/expedition.js'
import { wilds, encounter, dress, forestAlert } from './world/wilds.js'
import { tower, plaza, keepers } from './world/tower.js'
import { atGate, inTower } from './world/threshold.js'
import { inspectorHP, flare, bellKeeper, spread } from './combat/bell.js'
import { train, passengers } from './world/train.js'
import { aboard } from './world/transit.js'
import { lance, rammer, ramHP, pierce } from './combat/ram.js'
import { underground } from './world/transit.js'
import { tunnel, swarm } from './world/tunnel.js'
import { arc, chain, conductor, voltage } from './combat/conductor.js'
import { station } from './world/station.js'
import { onRail, stationBounds } from './world/transit.js'
import { squad, mutant } from './combat/rail.js'
import { pixelRatio } from './render/mobile.js'
import { inside, arsenal, depotBounds } from './world/depot.js'
import { warehouse } from './world/warehouse.js'
import { sequence, supplies } from './combat/loadout.js'
import { impact, limitFor } from './combat/poise.js'
import { profile } from './hunt/profile.js'
import { hunt, arenaState, toughness } from './hunt/run.js'
import { huntPanel } from './hunt/panel.js'
import { warden, maxHealth } from './combat/warden.js'
import { rack, articulate } from './actors/gear.js'
import {
  jumpState,
  aimShot,
  swordBeam,
  recharge as boltRecharge,
} from './combat/air.js'
import { hub, preferences } from './ui/hub.js'
import { hands } from './render/hands.js'
import { repel, recharge, pulseEffect } from './combat/pulse.js'
import { GLTFLoader } from '../vendor/three/GLTFLoader.js'
import { skinMob } from './render/batch.js'
import { batchStatic } from './render/batch.js'
import { route, constrain, ground, key } from './world/route.js'
import { alley } from './world/alley.js'
import { guide } from './world/guide.js'
import * as T from '../vendor/three/three.js'
import { sin, cos, hypot, min, max, atan2, clamp } from './core/math.js'
import { software } from './render/software.js'
import { buildRoof, bounds } from './world/roof.js'
import { actor } from './actors/rig.js'
import { pose as animate } from './actors/motion.js'
import { audio, play, cue, bindSound } from './core/audio.js'
import { bindControls } from './input/controls.js'
import { effects } from './vfx/effects.js'
import { follow, lookFilter } from './render/camera.js'
import { advanceZombies } from './combat/zombies.js'
import {
  duration,
  hitPower,
  crossedContact,
  knockback,
} from './combat/rules.js'
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  touch = matchMedia('(pointer:coarse)').matches,
  gpu = canvas.getContext('webgl2', { antialias: !touch }),
  renderer = gpu
    ? new T.WebGLRenderer({ canvas: canvas, context: gpu })
    : software(canvas),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.04, 200)
let quality = 1,
  slow = 0,
  fast = 0
function setResolution() {
  const base = gpu
    ? pixelRatio(innerWidth, innerHeight, devicePixelRatio, touch)
    : 1
  renderer.setPixelRatio(base * quality)
}
window.onresize = () => {
  setResolution()
  renderer.setSize(innerWidth, innerHeight)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
window.onresize()
const sky = buildRoof(scene)
if (gpu) batchStatic(scene, [sky])
else for (const o of scene.children) o.userData.fixed = true
const city = scene.children.filter((o) => o !== sky && !o.isLight)
const gltf = await new GLTFLoader()
  .loadAsync('assets/models/survivor.glb?v=p1')
  .catch((error) => {
    console.error('Survivor load failed', error)
    return null
  })
const hero = actor(scene, 0, 0, -9, gltf),
  zombies = [
    actor(scene, 1, -6, -5),
    actor(scene, 2, 7, -1),
    actor(scene, 3, -3, 6),
    actor(scene, 4, 6, 9),
  ],
  keys = {},
  menu = $('section')
if (gpu) for (const actor of zombies) skinMob(actor, touch)
let aim = 0,
  yaw = 0,
  pitch = 0.069,
  time = 0,
  awake = false,
  paused = false,
  over = false,
  attack = 0,
  heavy = false,
  combo = 1,
  dodge = 0,
  dx = 0,
  dz = 0,
  shake = 0

const fx = effects(
  scene,
  hero,
  !gpu || matchMedia('(pointer:coarse)').matches,
  !!gpu,
)
const viewModel = hands(hero, !!gpu)
const wave = pulseEffect(scene),
  origin = new T.Vector3()
const jump = jumpState(),
  beam = swordBeam(scene)
const forks = [swordBeam(scene), swordBeam(scene)]
const originArc = new T.Vector3(),
  endArc = new T.Vector3()
function connectArc(a, b, i) {
  originArc.copy(a.p)
  originArc.y += 1.18
  endArc.copy(b.p)
  endArc.y += 1
  forks[i].fire({ origin: originArc, end: endArc }, arc.color)
}
let boltCD = 0,
  recoil = 0
let cooldown = 0,
  casting = 0
let storage
try {
  storage = window.localStorage
} catch {}
const device = storage,
  prefs = preferences(device)
// Direct play uses a separate, disposable session, preserving campaign saves.
const map = new URLSearchParams(location.search).get('map')
// A hunt plays on a disposable campaign. Only the hunter record is kept.
const record = map === 'san' ? profile(device) : null,
  chase = record && hunt(record)
hero.maxHp = hero.hp = record ? record.maxHp() : 100
const high = ['ga-thap', 'tang-1'].includes(map),
  coach = high || map === 'boss-toa' || map === 'toa-07'
const metro = coach || ['boss-ham', 'toa-07', 'ham-tau'].includes(map)
const late = metro || ['ga-mua', 'boss-ga', 'ham-tau'].includes(map)
const weapons = [...arsenal, arc, lance, flare, chime]
const training = map === 'phong-tap'
const preview = [
  'phong-tap',
  ...trials,
  'boss-toa',
  'ga-thap',
  'tang-1',
  'boss-ham',
  'toa-07',
  'boss-ga',
  'ham-tau',
  'ben-den',
  'surround',
  'kho-47',
  'boss-47',
  'ga-mua',
  'san',
].includes(map)
  ? map
  : null
if (training || preview === 'surround') {
  hero.p.set(0, 0, 0)
  zombies.forEach((mob, i) => {
    const angle = (i * Math.PI) / 2 + 0.35
    mob.p.set(1.9 * sin(angle), 0, 1.9 * cos(angle))
    mob.root.rotation.y = angle
  })
}
if (preview)
  storage = {
    getItem: () =>
      trials.includes(preview)
        ? JSON.stringify(trialState(preview))
        : training || preview === 'surround'
          ? null
          : preview === 'kho-47' || preview === 'boss-47' || late
            ? JSON.stringify({
                clear: true,
                open: true,
                pierClear: true,
                signal: true,
                ...(preview === 'boss-47' || late
                  ? {
                      guardsClear: true,
                      gear: ['bow', 'book', 'ak'],
                      weapon: 'ak',
                    }
                  : {}),
                ...(late ? { core: true, depotClear: true } : {}),
                ...(preview === 'boss-ga' ? { waveClear: true } : {}),
                ...(metro
                  ? {
                      waveClear: true,
                      railClear: true,
                      pumped: true,
                      gear: ['book', 'bow', 'ak', 'arc'],
                      weapon: 'arc',
                      ...(preview === 'boss-ham' ? { tunnelWave: true } : {}),
                      ...(coach
                        ? {
                            tunnelWave: true,
                            tunnelClear: true,
                            power: true,
                            gear: ['book', 'bow', 'ak', 'arc', 'lance'],
                            weapon: 'lance',
                            ...(preview === 'boss-toa'
                              ? { trainWave: true }
                              : {}),
                            ...(high
                              ? {
                                  trainWave: true,
                                  trainClear: true,
                                  departed: true,
                                  gateClear: preview === 'tang-1',
                                  weapon: 'flare',
                                  gear: [
                                    'bow',
                                    'ak',
                                    'book',
                                    'arc',
                                    'lance',
                                    'flare',
                                  ],
                                }
                              : {}),
                          }
                        : {}),
                    }
                  : {}),
                spawn: {
                  x: 0,
                  z:
                    preview === 'tang-1'
                      ? 1443
                      : high
                        ? 1203
                        : coach
                          ? 963
                          : metro
                            ? 723
                            : late
                              ? 483
                              : 243,
                },
              })
            : JSON.stringify({
                clear: true,
                open: true,
                spawn: { x: 0, z: 45 },
              }),
    setItem() {},
    removeItem() {},
  }
// The hunt arena comes from the record, not from a preview checkpoint.
if (record)
  storage.getItem = () => JSON.stringify(arenaState(record.data.runs))
const startStreet = scene.children.length
const run = route(storage),
  street = alley(scene, run, gpu),
  hud = guide($, run, hero, play, preview === 'surround')
city.push(...scene.children.slice(startStreet), ...zombies.map((a) => a.root))
if (run.state.clear) {
  for (const a of zombies) {
    a.root.visible = false
    a.hp = 0
    a.death = 2
  }
  const loc = run.state.spawn || { x: 0, z: 7 }
  hero.p.set(loc.x, ground(loc.z), loc.z)
  constrain(hero.p, hero.p.clone(), run.state.open)
  yaw = Math.PI
  pitch = inside(hero.p) || onRail(hero.p) ? -0.04 : -0.18
  hero.root.rotation.y = yaw
}
const dockEnemies = run.state.pierClear
  ? []
  : [
      [-4.5, 52],
      [4.4, 54],
      [0, 57],
    ].map(([x, z], i) => {
      const mob = actor(scene, i + 1, x, z)
      mob.p.y = ground(z)
      mob.root.rotation.y = 0
      if (gpu) skinMob(mob, touch)
      return mob
    })
city.push(...dockEnemies.map((a) => a.root))
const depotRoot = new T.Group()
scene.add(depotRoot)
let depot
const getDepot = () => (depot ??= warehouse(depotRoot, gpu, run.state))
const rail = () => onRail(hero.p)
const below = () => underground(hero.p)
const outside = () => atGate(hero.p),
  inner = () => inTower(hero.p)
const riding = () => aboard(hero.p) && !outside()
const zone = () =>
  region(hero.p) === 'crown'
    ? 8
    : region(hero.p) === 'forest'
      ? 7
      : inner()
        ? 6
        : outside()
          ? 5
          : riding()
            ? 4
            : below()
              ? 3
              : rail()
                ? 2
                : inside(hero.p)
                  ? 1
                  : 0
const levels = new Map()
let inspector
function summonInspector() {
  const z = hero.p.z > 979 ? 965 : 988
  inspector = bellKeeper(actor(terminal.root, 4, 0, z), terminal.root, true)
  inspector.p.y = inspector.home.y = -4.8
  if (gpu) skinMob(inspector, touch)
  pack.push(inspector)
}
let bull
function summonBull() {
  const z = hero.p.z > 740 ? 727 : 749
  bull = rammer(actor(terminal.root, 4, 0, z), terminal.root, true)
  bull.p.y = bull.home.y = -4.8
  if (gpu) skinMob(bull, touch)
  pack.push(bull)
}
let chief
function summonChief() {
  chief = conductor(actor(terminal.root, 4, 0, 509), terminal.root)
  chief.p.y = chief.home.y = -4.8
  if (gpu) skinMob(chief, touch)
  pack.push(chief)
}
let terminal,
  pack = []
function addNew(kind, x, z) {
  const m = dress(
    actor(terminal.root, 1 + (pack.length % 4), x, z),
    kind,
    terminal.root,
  )
  if (gpu) skinMob(m, touch)
  pack.push(m)
  return m
}
function invokeCantor() {
  addNew('cantor', 0, hero.p.z > 1454 ? 1447 : 1459)
  engaged = true
}

function resetPack() {
  for (const mob of pack) {
    if (mob.hp) mob.p.copy(mob.home)
    if (mob.warning) mob.warning.visible = false
    if (mob.wave) mob.wave.radius = 0
    if (mob.rush) mob.rush.left = 0
    mob.wind = 0
    mob.push = null
    if (mob.mark) mob.mark.visible = false
  }
}
function enterZone() {
  if (zone()) scene.remove(...city)
  else scene.add(...city)
  if (rail()) depotRoot.removeFromParent()
  else if (!depotRoot.parent) scene.add(depotRoot)
  if (terminal) scene.remove(terminal.root, terminal.hall)
  if (!rail()) return
  const id = zone()
  if (levels.has(id)) {
    ;({ terminal, pack } = levels.get(id))
    scene.add(terminal.root, terminal.hall)
  } else {
    terminal =
      id >= 7
        ? wilds(scene, gpu, run.state.expedition, id === 8)
        : outside()
          ? tower(scene, gpu, run.state, inner())
          : (riding() ? train : below() ? tunnel : station)(
              scene,
              gpu,
              run.state,
            )
    const list =
      id >= 7
        ? []
        : inner()
          ? run.state.floorClear
            ? []
            : keepers
          : outside()
            ? run.state.gateClear
              ? []
              : plaza
            : riding()
              ? run.state.trainWave
                ? []
                : passengers
              : below()
                ? run.state.tunnelWave
                  ? []
                  : swarm
                : run.state.waveClear
                  ? []
                  : squad
    pack = list.map(([kind, x, z], i) => {
      const mob = actor(terminal.root, (i % 4) + 1, x, z)
      mob.p.y = ground(z)
      if (kind === 'bell') bellKeeper(mob, terminal.root)
      else if (kind === 'charger') rammer(mob, terminal.root)
      else mutant(mob, kind, terminal.root)
      if (gpu) skinMob(mob, touch)
      return mob
    })
    if (id >= 7)
      for (const [kind, x, z] of encounter(run.state.expedition, id === 8))
        addNew(kind, x, z)
    if (id === 6 && run.state.lit && !run.state.expedition.cantor)
      invokeCantor()
    if (!below() && run.state.waveClear && !run.state.railClear) summonChief()
    if (id === 3 && run.state.tunnelWave && !run.state.tunnelClear) summonBull()
    if (id === 4 && run.state.trainWave && !run.state.trainClear)
      summonInspector()
    levels.set(id, { terminal, pack })
  }
  resetPack()
}

const select = rack(hero.sword, !!gpu)
const current = () => weapons.find((w) => w.id === run.state.weapon)
const inDepot = () => inside(hero.p)
const limitMob = (mob) => depotBounds(mob.p)
const railLimit = (mob) => stationBounds(mob.p)
const enemyBounds = () =>
  rail()
    ? railLimit
    : inDepot()
      ? limitMob
      : hero.p.z > 43
        ? dockBounds
        : bounds
let guards = null,
  boss
function summon() {
  boss = warden(actor(scene, 4, 0, 266))
  boss.p.y = ground(266)
  if (gpu) skinMob(boss, touch)
  guards.push(boss)
}

function resetGuards() {
  guards.forEach((mob, i) => {
    if (mob.hp) {
      if (mob.boss) mob.p.set(0, -4.8, 266)
      else mob.p.set((i - 2) * 2, -4.8, 258 + i * 2)
      mob.wind = 0
      mob.push = null
    }
  })
}
function spawnGuards() {
  if (guards) {
    resetGuards()
    return
  }
  guards = run.state.guardsClear
    ? []
    : [
        [-4, 257],
        [2, 259],
        [6, 265],
        [-4, 268],
        [0, 270],
      ].map(([x, z], i) => {
        const mob = actor(scene, 1 + (i % 4), x, z)
        mob.p.y = ground(z)
        if (gpu) skinMob(mob, touch)
        return mob
      })
  if (run.state.guardsClear && !run.state.depotClear) summon()
}
if (inDepot()) spawnGuards()
const enemies = () =>
  rail() ? pack : inDepot() ? guards : hero.p.z > 43 ? dockEnemies : zombies
const walls = () =>
  rail() ? terminal.walls : inDepot() ? getDepot().walls : street.walls
const stock = run.state.stock,
  seq = sequence(stock)
hero.motion = seq.pose
hero.stock = stock
function reload() {
  if (
    paused ||
    over ||
    hero.weapon !== 'ak' ||
    hero.stun ||
    attack ||
    dodge ||
    casting ||
    seq.kind
  )
    return
  if (seq.start('reload')) play(125, 0.12, 0.15)
  else
    hud.notify(
      stock.mag === 30 ? 'Băng đạn đầy' : 'Tìm thùng đạn bên trái cửa kho',
    )
}
$('#load').onclick = reload
function syncGear() {
  const weapon = current()
  if (hero.weapon !== weapon.id) seq.cancel()
  hero.weapon = weapon.id
  $('#load').hidden = weapon.id !== 'ak'

  select(weapon.id)
  $('#equip').hidden = run.state.gear.length === 1
  $('#equip').textContent =
    weapons.indexOf(weapon) + 1 + ' · ' + weapon.name + ' ⇄'
  $('#hit span').textContent = weapon.label
  $('#hit').setAttribute('aria-label', weapon.label)
  $('#hit svg').style.color = weapon.color
    ? '#' + weapon.color.toString(16).padStart(6, '0')
    : ''
}
syncGear()
function equip(id) {
  if (attack || casting || paused || over) return
  if (run.equip(id, hero.p)) syncGear()
  else hud.notify('Chưa nhặt vũ khí này')
}
$('#equip').onclick = () => {
  const list = run.state.gear
  equip(list[(list.indexOf(hero.weapon) + 1) % list.length])
}
let fireCD = 0,
  trigger = 0,
  engaged = false
let counterWindow = 0,
  counterSwing = false,
  trainDodge = false,
  trainPush = false,
  trainCounter = false
if (zone()) enterZone()
if (chase) pack.forEach(toughen)

function toughen(mob) {
  mob.hp *= toughness
  if (mob.boss) mob.cap = mob.hp
}

function dockBounds(a) {
  a.p.x = clamp(a.p.x, -7.44, 7.44)
  a.p.z = clamp(a.p.z, 44.35, 58.54)
  a.p.y = ground(a.p.z)
}
const velocity = new T.Vector3()
const look = lookFilter(yaw, pitch)
const panel = hub($, device, prefs, run, hero, preview, () => {
  cam.fov = prefs.fov
  cam.updateProjectionMatrix()
  pitch = clamp(pitch, prefs.first ? -1.2 : -0.88, prefs.first ? 1.18 : 0.39)
  look.reset(yaw, pitch)
})
const sheet = record && huntPanel($, record)
const metrics = $('#metrics')
const fpsToggle = $('#showFps')
fpsToggle.onchange = () => {
  metrics.hidden = !fpsToggle.checked
}
let elapsed = 0,
  frames = 0
window.addEventListener('keydown', (e) => {
  if (paused) return
  if (!e.repeat && /^Digit[1-8]$/.test(e.code))
    equip(weapons[Number(e.code[5]) - 1].id)
  if (e.code === 'KeyT' && !e.repeat) reload()
  if (e.code === 'KeyV' && !e.repeat) {
    fx.toggle()
    hud.notify(fx.enabled ? 'Hiệu ứng đầy đủ' : 'Hiệu ứng tối giản')
  }
  if (e.code === 'KeyF' && !e.repeat) {
    fpsToggle.checked = !fpsToggle.checked
    fpsToggle.onchange()
  }
})
let queued = -1,
  wait = 0,
  freeze = 0
function use() {
  if (!chase && !paused && !over && !jump.airborne) {
    const before = zone(),
      day = run.state.expedition.day,
      wasLit = run.state.lit,
      wasSealed = run.state.expedition.sealed
    hud.interact()
    if (!wasLit && run.state.lit) invokeCantor()
    const dayChanged = day !== run.state.expedition.day
    if (dayChanged) {
      for (const id of [7, 8]) {
        const previous = levels.get(id)
        if (previous) previous.terminal.dispose(previous.pack)
        levels.delete(id)
      }
      hero.hp = 100
    }
    if (
      !wasSealed &&
      run.state.expedition.sealed &&
      isSurge(run.state.expedition)
    ) {
      for (const [kind, x, z] of encounter(run.state.expedition, true))
        addNew(kind, x, z)
    }
    if (before === 7 && !zone()) hero.hp = 100
    syncGear()
    if (before !== zone() || dayChanged) {
      enterZone()
      seq.cancel()
      if (inDepot()) spawnGuards()
      velocity.set(0, 0, 0)
      yaw = zone() > before ? Math.PI : 0
      pitch = zone() ? -0.04 : -0.12
      hero.root.rotation.y = yaw
      look.reset(yaw, pitch)
      engaged = false
      cam.userData.blocked = 0
      for (const mob of guards || []) mob.root.visible = inDepot() && mob.hp > 0
    }
  }
}
$('#use').onpointerdown = use
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyE' && !e.repeat) use()
})
window.addEventListener('pagehide', () => {
  if (run.state.clear) run.save(hero.p)
})
bindSound($)
const controls = bindControls({
  canvas,
  $,
  keys,
  action,
  audio,
  pause,
  isPaused: () => paused,
  isOver: () => over,
  prefs,
  toggleView: panel.toggle,
  rotate(x, y) {
    look.push(x, y, prefs.first)
  },
})
const move = () => controls.move(yaw)
function pose(a, d, speed) {
  animate(a, d, speed, { time, attack, heavy, combo, dodge })
}
// At low FPS the same display frame can contain several combat steps.
// Keep windup and damage simulation at full rate, pose each mob only once.
function queuePose(mob, d, speed) {
  mob.poseTime = (mob.poseTime || 0) + d
  mob.poseDistance = (mob.poseDistance || 0) + speed * d
}
function flushPoses() {
  for (const mob of enemies()) {
    if (!mob.poseTime) continue
    // Distant animation alone runs at a lower cadence. AI, hit tests and attack cues stay full rate.
    if (
      touch &&
      mob.hp &&
      !mob.boss &&
      !mob.wind &&
      !mob.rush?.left &&
      !mob.stun &&
      mob.poseTime < 1 / 24 &&
      hero.p.distanceToSquared(mob.p) > 100
    )
      continue
    if (mob.hp) pose(mob, mob.poseTime, mob.poseDistance / mob.poseTime)
    mob.poseTime = mob.poseDistance = 0
  }
}
// paused is set before the pointer is released, so the lock change that follows
// does not open the HUB.
function setPaused(value) {
  look.reset(yaw, pitch)
  paused = value
  frames = elapsed = 0
  if (paused && document.pointerLockElement === canvas)
    document.exitPointerLock()
  $('main').inert = paused
  controls.reset()
  queued = -1
}
function pause(msg) {
  // Nothing may open the HUB, or resume the game, behind a hunt panel.
  if (held) return
  setPaused(!!msg)
  menu.hidden = !paused
  if (paused) panel.show(msg, starting)
  $('#go').hidden = over
}
// While a hunt panel is open there is no simulation and no player input.
function hold() {
  held = true
  setPaused(true)
  menu.hidden = true
}
// Call straight from a click, so audio and pointer lock are allowed.
function release() {
  sheet.hide()
  held = false
  setPaused(false)
  audio()
  controls.resume()
}
function restock() {
  seq.cancel()
  Object.assign(stock, supplies())
}
function spawnPhase(list) {
  restock()
  for (const [kind, x, z] of list) toughen(addNew(kind, x, z))
  engaged = true
}
function startHunt() {
  chase.begin()
  fitHero()
  restock()
  release()
  hud.notify('Dọn bầy quái để gọi Cổ Thụ', 2)
}
function bankHunt() {
  sheet.hide()
  chase.bank()
  showResult()
}
function stayHunt() {
  spawnPhase(chase.stay())
  release()
  hud.notify('Đợt cuồng nộ · Đừng gục ngã', 2)
}
// Moves the hunt on once the pack is empty. Returns how many enemies arrived.
function advanceHunt() {
  const from = chase.state.phase,
    list = chase.cleared(),
    { phase } = chase.state
  if (phase === from) return 0
  if (phase === 'choice') {
    hold()
    sheet.choice(bankHunt, stayHunt)
  } else if (phase === 'done') showResult()
  else {
    spawnPhase(list)
    hud.notify('Cổ Thụ trỗi dậy · Canh vòng rễ', 2)
  }
  return list.length
}
function showResult() {
  over = true
  hold()
  const { result, pending, earned } = chase.state
  sheet.result({ result, cores: pending, earned }, () => {
    sheet.hide()
    location.reload()
  })
}
$('#pause').onclick = () => pause('Tạm dừng')
$('#go').onclick = () => {
  pause('')
  audio()
  controls.resume()
}
$('#reset').onclick = () => {
  if (
    !preview &&
    run.state.clear &&
    !confirm('Chơi lại từ đầu và xóa vật tư của lượt này?')
  )
    return
  try {
    storage.removeItem(key)
  } catch {}
  location.reload()
}
window.onblur = () => {
  if (!paused && !starting) pause('Tạm dừng')
}
function turn(o, t, k) {
  o.rotation.y += atan2(sin(t - o.rotation.y), cos(t - o.rotation.y)) * k
}
function action(k) {
  if (paused || over) return
  if (k === 5) {
    if (!hero.stun && !dodge && jump.launch()) {
      awake = true
      audio()
      play(175, 0.11, 0.12)
    }
    return
  }
  if (seq.kind) {
    if (k === 0 && hero.cd <= 0) seq.cancel()
    else return
  }
  if (
    k === 1 &&
    (hero.weapon === 'chime' ||
      hero.weapon === 'flare' ||
      hero.weapon === 'lance' ||
      hero.weapon === 'arc' ||
      hero.weapon === 'ak') &&
    fireCD > 0
  )
    return
  if (k === 4 && boltCD > 0) return
  if (k === 3 && cooldown > 0) return
  if (attack > 0 || dodge > 0 || hero.stun > 0 || casting > 0) {
    queued = k
    wait = k === 1 && attack && !heavy ? attack + 0.08 : 0.155
    return
  }
  awake = true
  audio()
  if (k === 2 && hero.weapon !== 'sword') equip('sword')
  if (k === 4 || (k === 1 && hero.weapon !== 'sword')) {
    const w = k === 4 ? null : current()
    if (w) {
      if (!seq.start(w.id)) {
        hud.notify(
          w.id === 'chime'
            ? 'Cần 12 mana'
            : w.id === 'flare'
              ? 'Cần 16 mana'
              : w.id === 'lance'
                ? 'Cần 18 mana'
                : w.id === 'arc'
                  ? 'Cần 12 mana'
                  : w.id === 'book'
                    ? 'Cần 25 mana'
                    : 'Hết đạn hoặc tên · Tiếp tế bên trái cửa kho',
        )
        return
      }
      if (seq.kind) {
        play(w.id === 'book' ? 290 : 165, 0.28, 0.12)
        return
      }
    }
    shoot(w)
    return
  }
  if (k === 3) {
    cooldown = recharge
    casting = 0.42
    origin.copy(hero.p)
    if (training && enemies().some((a) => a.hp && a.p.distanceTo(hero.p) <= 4))
      trainPush = true
    repel(hero, enemies(), enemyBounds())
    play(340, 0.41, 0.34)
    return
  }
  if (k === 0) {
    if (hero.cd > 0) return
    ;[dx, dz] = move()
    if (hypot(dx, dz) < 0.1) {
      dx = -sin(yaw)
      dz = -cos(yaw)
    }
    dodge = 0.32
    hero.cd = 0.76
    play(210, 0.19, 0.22)
    return
  }
  heavy = k === 2
  counterSwing = !heavy && counterWindow > 0
  if (counterSwing) counterWindow = 0
  if (!heavy) combo *= -1
  attack = duration(heavy)
  // Quiet, so the hit or miss cue at contact stands out.
  play(heavy ? 360 : 580, 0.26, 0.07)
  let target = enemies()
    .filter((a) => a.hp > 0 && hero.p.distanceTo(a.p) < 3.25)
    .sort((a, b) => hero.p.distanceTo(a.p) - hero.p.distanceTo(b.p))[0]
  aim =
    target && !prefs.first
      ? atan2(hero.p.x - target.p.x, hero.p.z - target.p.z)
      : yaw
}
function shoot(w) {
  const weapon = w?.id ?? 'beam',
    before = landed,
    wound = (mob, n) => damage(mob, n, hero, true, weapon)
  const shot = aimShot(cam, hero, enemies(), walls(), w?.range)
  if (w) {
    fireCD =
      w.id === 'chime' ||
      w.id === 'flare' ||
      w.id === 'lance' ||
      w.id === 'arc' ||
      w.id === 'ak'
        ? w.delay
        : 0
    trigger = 0.14
  } else boltCD = boltRecharge
  recoil = w?.id === 'ak' ? 0.14 : 0.31
  if (zone()) engaged = true
  if (w?.id === 'flare') {
    const v = shot.end.clone().sub(shot.origin)
    for (let i = 0; i < 2; i++) {
      const end = v
        .clone()
        .applyAxisAngle(new T.Vector3(0, 1, 0), i ? 0.31 : -0.31)
        .add(shot.origin)
      forks[i].fire({ origin: shot.origin, end }, flare.color)
    }
    for (const mob of spread(shot, enemies(), walls())) wound(mob, w.splash)
  }
  if (w?.id === 'lance') {
    for (const mob of pierce(shot, enemies(), walls())) wound(mob, w.damage)
  }
  beam.fire(shot, w?.color)
  if (shot.target) {
    if (w?.id === 'arc')
      chain(shot.target, enemies(), wound, hero, fx, connectArc)
    const bonus =
      w?.id === 'chime'
        ? (run.state.expedition.forged ? 2 : 0) +
          (run.state.expedition.awakened ? 2 : 0)
        : 0
    wound(shot.target, (w?.damage ?? 2) + bonus)
    if (w?.id === 'chime' && !chase) {
      const ex = run.state.expedition,
        old = ex.mastery
      practiceHit(ex)
      if (old !== ex.mastery) run.save(hero.p)
      if (old === 2 && ex.awakened)
        hud.notify('Âm Xoa thức tỉnh · Đường lên đài đã mở', 2)
    }
    if (w?.id === 'book') {
      fx.burst(shot.target.p, 'perfect')
      for (const mob of enemies())
        if (
          mob !== shot.target &&
          mob.hp &&
          mob.p.distanceTo(shot.target.p) < 3.2
        )
          wound(mob, 2)
    }
    $('#reticle').animate(
      [
        {
          transform: 'translate(-50%,-50%) scale(1.7)',
          filter: 'drop-shadow(0 0 4px #5ff)',
        },
        { transform: 'translate(-50%,-50%) scale(1)' },
      ],
      170,
    )
  }
  if (landed === before) cue('miss')
  play(
    w?.id === 'ak' ? 85 : w?.id === 'bow' ? 420 : 740,
    w?.id === 'ak' ? 0.07 : 0.25,
    0.18,
  )
}
// Enemy hits landed so far, to tell a swing or shot that touched nothing.
let landed = 0
function damage(a, n, from, ranged = false, weapon, extra = 0) {
  const u = a.p.clone().sub(from.p).normalize()
  // The hero has no z and staggers on every hit.
  if (!a.z) {
    a.hp = max(0, a.hp - n)
    a.stun = 0.16
    a.wind = 0
    shake = 0.11
    play(93, 0.33, 0.52)
    a.p.addScaledVector(u, knockback(n))
    fx.burst(a.p, 'hit')
    $('#hurt').style.opacity = 1
    return
  }
  if (!a.hp) return
  landed++
  const left = a.hp - n * (record ? record.scale(weapon) : 1)
  // Scaled damage must not leave a float crumb alive.
  a.hp = left > 1e-6 ? left : 0
  // Enemies stun and drop their attack only when their poise breaks.
  const broke = impact(a, weapon, extra)
  // Only the breaking hit shoves fully, so knockback cannot pin either.
  if (!a.boss) a.p.addScaledVector(u, knockback(n) * (broke ? 1 : 0.15))
  if (!a.hp) {
    a.wind = 0
    chase?.kill(!!a.boss)
  }
  shake = 0.055
  // Hit-stop only ever lengthens, so a later hit cannot cut a break's short.
  if (!ranged) freeze = max(freeze, heavy ? 0.057 : 0.033)
  else if (weapon !== 'ak') freeze = max(freeze, 0.02)
  if (broke) freeze = max(freeze, 0.06)
  cue(broke ? 'break' : 'hit')
  fx.burst(a.p, 'hit')
}
function tick(d) {
  time += d
  counterWindow = Math.max(0, counterWindow - d)
  const event = seq.step(d)
  if (event === 'insert') play(210, 0.09, 0.21)
  else if (event) shoot(current())

  fireCD = max(0, fireCD - d)
  trigger = max(0, trigger - d)
  hero.kick = trigger / 0.14
  hero.pitch = pitch
  if (
    (inDepot() && hero.p.z >= 251) ||
    (rail() &&
      hero.p.z >=
        (inner()
          ? 1447
          : outside()
            ? 1207
            : riding()
              ? 967
              : below()
                ? 727
                : 487))
  )
    engaged = true
  if (
    controls.firing &&
    !seq.kind &&
    ((hero.weapon === 'chime' && stock.mana >= 12) ||
      (hero.weapon === 'flare' && stock.mana >= 16) ||
      (hero.weapon === 'lance' && stock.mana >= 18) ||
      (hero.weapon === 'arc' && stock.mana >= 12) ||
      ((stock.mag || stock.reserve) && hero.weapon === 'ak')) &&
    !fireCD &&
    !attack &&
    !dodge &&
    !casting &&
    !hero.stun
  )
    action(1)
  if (hero.weapon === 'ak' && !stock.mag && stock.reserve && !fireCD) reload()
  jump.step(d, hero)
  boltCD = max(0, boltCD - d)
  recoil = max(0, recoil - d)
  hero.shot = hero.weapon === 'sword' ? Math.sin((Math.PI * recoil) / 0.31) : 0
  beam.update(d)
  for (const fork of forks) fork.update(d)
  cooldown = max(0, cooldown - d)
  casting = max(0, casting - d)
  hero.cast = casting / 0.42
  wave(casting ? 1 - hero.cast : 0, origin, fx.enabled)
  const prev = hero.p.clone(),
    prevYaw = hero.root.rotation.y
  wait -= d
  if (wait > 0 && queued >= 0 && !attack && !dodge && !hero.stun && !casting) {
    const key = queued
    queued = -1
    action(key)
  }
  let [x, z] = move(),
    v = hypot(x, z),
    speed = keys.ShiftLeft || keys.ShiftRight || controls.sprint ? 5.7 : 3.45
  if (v > 0.1) awake = true
  if (prefs.first) hero.root.rotation.y = yaw
  else if (attack || recoil || seq.kind)
    turn(hero.root, attack ? aim : yaw, 1 - Math.exp(-22 * d))

  const ease = 1 - Math.exp(-(v > 0.05 ? 13 : 17) * d)
  const pace = hero.stun ? 0 : attack ? (heavy ? 0.4 : 0.89) : 1
  velocity.x += (x * speed * pace - velocity.x) * ease
  velocity.z += (z * speed * pace - velocity.z) * ease
  if (dodge > 0) {
    hero.p.x += dx * min(d, dodge) * 8
    hero.p.z += dz * min(d, dodge) * 8
  } else {
    hero.p.addScaledVector(velocity, d)
    if (!prefs.first && !attack && !recoil && !seq.kind && v > 0.05)
      turn(hero.root, atan2(-velocity.x, -velocity.z), 1 - Math.exp(-14 * d))
  }
  hero.stun = max(0, hero.stun - d)
  hero.cd -= d
  const before = attack
  attack = max(0, attack - d)
  dodge = max(0, dodge - d)
  if (crossedContact(before, attack, heavy)) {
    const struck = landed
    for (let a of enemies()) {
      let l = hero.p.distanceTo(a.p),
        b = atan2(hero.p.x - a.p.x, hero.p.z - a.p.z)
      const power = hitPower(l, b - hero.root.rotation.y, heavy)
      if (a.hp && power) {
        damage(
          a,
          power + (counterSwing ? 2 : 0),
          hero,
          false,
          heavy ? 'spin' : 'sword',
          counterSwing ? 3 : 0,
        )
        if (counterSwing) {
          fx.burst(a.p, 'perfect')
          hud.notify('Phản kích! +2', 0.85)
          trainCounter = true
        }
      }
    }
    if (landed === struck) cue('miss')
  }
  constrain(hero.p, prev, run.state.open)
  const delta = hero.root.rotation.y - prevYaw
  hero.turnRate = atan2(sin(delta), cos(delta)) / d
  const travelled = hypot(hero.p.x - prev.x, hero.p.z - prev.z)
  pose(hero, d, dodge ? 0 : Math.min(speed, travelled / d))
  advanceZombies({
    hero,
    zombies: enemies(),
    d,
    awake: zone() ? engaged : awake && hero.p.z < 61,
    alert:
      zone() === 7
        ? (actor, near) =>
            forestAlert(
              actor,
              // A hunt has no camp to hide in while picking off the pack.
              chase ? { x: hero.p.x, z: max(hero.p.z, 1689) } : hero.p,
              run.state.expedition,
              Math.hypot(velocity.x, velocity.z) > 3.8 ||
                attack > 0 ||
                trigger > 0,
              near,
            )
        : undefined,
    dodge,
    damage,
    turn,
    bell(near) {
      play(near ? 960 : 390, near ? 0.18 : 0.42, 0.15)
      hud.notify(
        near ? 'Nhảy ngay!' : 'Sóng chuông · Canh nhảy',
        near ? 0.52 : 1.25,
      )
    },
    rush() {
      hud.notify('Sắp bị húc · Né ngang!', 0.75)
    },
    shock() {
      hud.notify('Sét đánh · Né ngang!', 0.85)
    },
    poison() {
      hud.notify('Vòng độc · Né ngay!', 0.9)
    },
    pose: queuePose,
    bounds: enemyBounds(),
    fx,
    perfect() {
      fx.burst(hero.p, 'perfect')
      counterWindow = 0.95
      trainDodge = true
      hud.notify('Né hoàn hảo · J phản kích', 0.95)
      play(1240, 0.36, 0.3)
      freeze = 0.072
    },
  })
  constrain(hero.p, prev, run.state.open)
  fx.update(d, prefs.first ? 0 : attack, heavy, combo, dodge)
  // A hunt ends on death. It never respawns.
  if (!hero.hp && chase) {
    chase.die()
    showResult()
    return
  }
  if (!hero.hp && training) {
    hero.hp = 100
    hero.stun = 0
    hero.p.set(0, 0, -0.4)
    hud.notify('Hồi sức tại phòng tập', 1)
  }
  if (!hero.hp && hero.p.z > 43) {
    seq.cancel()
    hero.hp = 100
    if (rail()) {
      hero.p.set(0, -4.8, respawnZ(zone()))
      resetPack()
      engaged = false
    } else if (inDepot()) {
      hero.p.set(0, -4.8, 243)
      resetGuards()
      engaged = false
    } else hero.p.set(0, -4.8, 40)
    velocity.set(0, 0, 0)
    run.save(hero.p)
    hud.notify(
      zone() === 8
        ? 'Hồi sức tại Đài Quan Trắc'
        : zone() === 7
          ? 'Hồi sức tại trại rừng'
          : inner()
            ? 'Hồi sức tại Điện Chuông'
            : outside()
              ? 'Hồi sức tại Ga Chân Tháp'
              : rail()
                ? below()
                  ? riding()
                    ? 'Hồi sức tại toa 07'
                    : 'Hồi sức tại hầm tàu'
                  : 'Hồi sức tại Ga Mưa'
                : inDepot()
                  ? 'Hồi sức tại Kho 47'
                  : 'Đã hồi sức ở Tạp hóa Cô Ba',
      2,
    )
  }
  if (!hero.hp) {
    over = true
    pause('Bạn đã gục ngã')
  }
}
function showText(selector, value) {
  const el = $(selector)
  if (el.textContent !== value) el.textContent = value
}
function refreshHealth() {
  $('#hp').style.width = (100 * hero.hp) / hero.maxHp + '%'
  showText('#num', String(hero.hp))
}
// Full health at the record's current maximum, before a hunt begins.
function fitHero() {
  hero.maxHp = hero.hp = record.maxHp()
  refreshHealth()
}
function huntGoal(left) {
  const { phase } = chase.state
  return phase === 'wave'
    ? 'Dọn bầy quái · Còn ' +
        left +
        ' · ' +
        habitat(run.state.expedition).cover
    : phase === 'boss'
      ? 'Hạ Cổ Thụ · Né vòng rễ'
      : phase === 'enraged'
        ? 'Đợt cuồng nộ · Còn ' + left
        : phase === 'choice'
          ? 'Mang lõi về hay ở lại'
          : phase === 'done'
            ? 'Chuyến săn đã kết thúc'
            : 'Chuẩn bị đi săn'
}
function refreshHud(d) {
  let remaining = 0
  for (const mob of enemies()) if (mob.hp) remaining++
  if (!rail() && run.state.signal && (inDepot() || hero.p.z > 43))
    getDepot().update(time, inDepot())
  else if (!rail() && depot) depot.update(time, false)
  if (rail()) {
    terminal.update(time)
    const x = run.state.expedition,
      id = zone()
    if (
      id === 7 &&
      !x.source &&
      habitat(x).id === 'spore' &&
      pack.some((a) => a.kind === 'nest' && !a.hp)
    ) {
      x.source = true
      run.save(hero.p)
      hud.notify('Ổ nguồn đã tắt · Cầu thang an toàn', 2)
    }
    if (chase) {
      // A hunt gives no expedition progress or rewards.
      if (!remaining) remaining = advanceHunt()
    } else if (!remaining) {
      if (id >= 7 || (id === 6 && run.state.lit)) {
        const event = resolveEncounter(x, id, pack)
        if (event === 'hunt') {
          addNew('elder', 0, hero.p.z > 1708 ? 1693 : 1714)
          engaged = true
          remaining = 1
        }
        if (event) {
          const messages = {
            hunt: 'Cổ Thụ trỗi dậy · Canh vòng rễ',
            guardian: 'Rừng hồi phục · Thu lõi ở gốc cây',
            surge: 'Vết nứt đã khép · +1 lõi',
            summit: 'Chạm trụ để ổn định đài',
            cantor: 'Nhặt Âm Xoa gần chuông',
          }
          run.save(hero.p)
          hud.notify(messages[event], 2)
        }
      } else if (outside()) {
        const flag = inner() ? 'floorClear' : 'gateClear'
        if (!run.state[flag]) {
          run.state[flag] = true
          run.save(hero.p)
          hud.notify(inner() ? 'Đến chuông thắp ấn' : 'Cổng tháp đã mở', 2)
        }
      } else if (riding()) {
        if (!run.state.trainWave) {
          run.state.trainWave = true
          run.save(hero.p)
          summonInspector()
          engaged = true
          remaining = 1
          hud.notify('Soát Vé · Nhảy qua vòng đỏ', 2)
        } else if (!run.state.trainClear && inspector) {
          run.defeatInspector(hero.p, inspector.p)
          hud.notify('Soát Vé rơi Hỏa Liên', 2)
        }
      } else if (below()) {
        if (!run.state.tunnelWave) {
          run.state.tunnelWave = true
          run.save(hero.p)
          summonBull()
          engaged = true
          remaining = 1
          hud.notify('Thiết Ngưu · Tránh đường húc màu cam', 2)
        } else if (!run.state.tunnelClear && bull) {
          run.defeatBull(hero.p, bull.p)
          hud.notify('Thiết Ngưu rơi Xuyên Tâm', 2)
        }
      } else if (!run.state.waveClear) {
        run.state.waveClear = true
        run.save(hero.p)
        summonChief()
        engaged = true
        remaining = 1
        hud.notify('Trưởng Ga xuất hiện · Né sét', 2)
      } else if (!run.state.railClear && chief) {
        run.defeatConductor(hero.p, chief.p)
        hud.notify('Trưởng Ga rơi Lôi Tuyến', 2)
      }
    }
  }
  articulate(hero.sword, hero.weapon, seq.pose, stock)
  const w = current()
  const supply =
    w.id === 'ak'
      ? stock.mag + ' / ' + stock.reserve
      : w.id === 'chime' ||
          w.id === 'flare' ||
          w.id === 'lance' ||
          w.id === 'arc' ||
          w.id === 'book'
        ? Math.floor(stock.mana) + ' MP'
        : w.id === 'bow'
          ? stock.arrows + ' tên'
          : ''
  showText(
    '#equip',
    weapons.indexOf(w) + 1 + ' · ' + w.name + ' ' + supply + ' ⇄',
  )
  showText(
    '#load',
    seq.kind === 'reload' ? 'Nạp ' + seq.remaining.toFixed(1) : 'Nạp · T',
  )
  if (inDepot() && !remaining && !run.state.guardsClear) {
    run.state.guardsClear = true
    run.save(hero.p)
    summon()
    engaged = true
    remaining = 1
    hud.notify('Giám kho đã thức tỉnh • Né vòng đỏ', 2)
  }
  const wildBoss = zone() >= 6 ? pack.find((m) => m.boss && m.hp) : null
  const foe =
    wildBoss ||
    (riding()
      ? inspector
      : inDepot()
        ? boss
        : zone() === 2
          ? chief
          : zone() === 3
            ? bull
            : null)
  const cap =
    wildBoss?.cap ||
    (foe === inspector
      ? inspectorHP
      : foe === bull
        ? ramHP
        : foe === chief
          ? voltage
          : maxHealth)
  $('#warden').hidden = !foe?.hp
  // The stagger bar fills with poise, and reads full while the boss is broken.
  const broken = !!foe?.hp && foe.broken > 0
  $('#warden').classList.toggle('broken', broken)
  $('#poise').style.width = broken
    ? '100%'
    : foe?.hp
      ? (100 * (foe.poise || 0)) / limitFor(foe).max + '%'
      : '0%'
  if (foe?.hp) {
    showText(
      '#warden span',
      (wildBoss
        ? { cantor: 'CHỦ CHUÔNG', elder: 'CỔ THỤ', rift: 'GIỮ TRỤ' }[
            wildBoss.kind
          ] || 'TRÙM THÁP'
        : foe === inspector
          ? 'SOÁT VÉ'
          : foe === bull
            ? 'THIẾT NGƯU'
            : foe === chief
              ? 'TRƯỞNG GA'
              : 'GIÁM KHO') +
        (foe.hp <= cap / 2 ? ' · CUỒNG NỘ' : '') +
        ' · ' +
        Math.ceil(foe.hp - 1e-6) +
        ' / ' +
        cap,
    )
    $('#warden div').style.width = (100 * foe.hp) / cap + '%'
  }
  if (inDepot() && !remaining && !run.state.depotClear) {
    run.defeatWarden(hero.p, boss?.p)
    hud.notify('Giám kho rơi lõi · Nhấn E để nhặt', 2)
  }
  showText(
    '#hit i',
    seq.kind && seq.kind !== 'reload' ? seq.remaining.toFixed(1) : '',
  )
  if (hero.p.z > 43 && !run.state.pierClear && !remaining) {
    run.state.pierClear = true
    run.save(hero.p)
    hud.notify('Bến đã sạch • Qua cầu bật đèn', 2.2)
  }
  showText('#bolt i', boltCD ? boltCD.toFixed(1) : '')
  showText('#pulse i', cooldown ? cooldown.toFixed(1) : '')
  showText('#dash i', hero.cd > 0 ? hero.cd.toFixed(1) : '')
  refreshHealth()
  $('#hurt').style.opacity = max(0, +$('#hurt').style.opacity - 2 * d)
  if (!remaining && !run.state.clear) {
    run.state.clear = true
    run.save(hero.p)
    hud.notify('Đã dọn sạch sân thượng • Tìm cửa Hẻm 17', 2.2)
  }
  for (const mob of dockEnemies)
    mob.root.visible =
      run.state.open && hero.p.z > 29 && (mob.hp > 0 || mob.death <= 0.38)
  if (!zone()) street.update(time)
  hud.update(remaining, yaw, zone() ? engaged : awake, controls.mouseActive)
  if (training) {
    showText('#zone', 'HUB / PHÒNG TẬP · KHÔNG LƯU')
    showText(
      '#goal',
      (trainPush ? '✓' : '○') +
        ' Sóng lực Q   ' +
        (trainDodge ? '✓' : '○') +
        ' Né sát nhịp L   ' +
        (trainCounter ? '✓' : '○') +
        ' Phản kích J',
    )
    $('#pointer').hidden = true
    $('#use').hidden = true
    if (!remaining)
      showText('#note', 'Mở HUB để tập lại hoặc trở về chiến dịch')
  }
  if (chase) {
    showText(
      '#zone',
      'SĂN LÕI　/　' + habitat(run.state.expedition).name.toUpperCase(),
    )
    showText('#goal', huntGoal(remaining))
    showText(
      '#slots',
      `Cấp ${record.data.level} · Chuyến này +${chase.state.earned} XP`,
    )
    $('#pointer').hidden = true
    $('#use').hidden = true
  }
}
let starting = true,
  held = false,
  last = performance.now()
function frame(t) {
  let d = clamp((t - last) * 0.001, 0.0001, 0.18)
  last = t
  // Points spent on the prepare screen show in the HP bar at once.
  if (chase?.state.phase === 'ready') fitHero()
  if (!paused) {
    if (keys.ArrowLeft || keys.ArrowRight)
      look.push(d * (keys.ArrowLeft ? -2 : 2), 0, prefs.first)
    ;[yaw, pitch] = look.step(yaw, pitch, d, prefs)
    // A hunt draws one posed step, then waits for the player.
    let budget = chase && starting ? 1 / 60 : d
    while (budget > 0 && !paused) {
      const step = min(budget, 1 / 45)
      budget -= step
      if (freeze > 0) freeze -= step
      else tick(step)
    }
    flushPoses()
    refreshHud(d)
    shake = follow(cam, sky, scene, hero, yaw, pitch, shake, d, walls(), prefs)
    if (prefs.first)
      viewModel.update(cam.aspect, time, attack, combo, heavy, dodge, hero.cast)
    let draws = 0
    if (gpu) {
      fx.flush()
      renderer.render(scene, cam)
      draws = renderer.info.render.calls
      if (prefs.first) {
        renderer.autoClear = false
        renderer.clearDepth()
        renderer.render(viewModel.scene, viewModel.camera)
        draws += renderer.info.render.calls
        renderer.autoClear = true
      }
    } else renderer.render(scene, cam, prefs.first ? viewModel : null)
    if (starting) {
      $('#loading').remove()
      if (chase) {
        hold()
        // A first save lets the panel warn when progress cannot be kept.
        record.save()
        sheet.prepare(startHunt)
      } else if (!preview) pause('Trạm trú ẩn')
      starting = false
    }
    frames++
    if (!elapsed) {
      elapsed = t
      frames = 0
    }
    if (t - elapsed > 650) {
      // Hysteresis keeps short stalls and pauses from repeatedly reallocating the canvas.
      if (elapsed !== t) {
        const ms = (t - elapsed) / Math.max(1, frames)
        slow = ms > (gpu ? 22 : 39) ? slow + 1 : 0
        fast = ms < (gpu ? 17.7 : 27) ? fast + 1 : 0
        if ((slow >= 2 && quality > 0.7) || (fast >= 7 && quality < 1)) {
          quality = clamp(quality + (slow >= 2 ? -0.15 : 0.075), 0.7, 1)
          slow = fast = 0
          setResolution()
        }
      }
      metrics.textContent =
        Math.round((frames * 1000) / (t - elapsed)) +
        ' FPS · ' +
        ((t - elapsed) / frames).toFixed(1) +
        ' ms · ' +
        (gpu ? draws + ' draws' : 'CPU')
      frames = 0
      elapsed = t
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
