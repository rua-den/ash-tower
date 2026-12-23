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
import { audio, play, bindSound } from './core/audio.js'
import { bindControls } from './input/controls.js'
import { effects } from './vfx/effects.js'
import { follow, lookFilter } from './render/camera.js'
import { advanceZombies } from './combat/zombies.js'
import { duration, hitPower, crossedContact } from './combat/rules.js'
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  gpu = canvas.getContext('webgl2', { antialias: true }),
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
    ? min(
        devicePixelRatio,
        1.65,
        Math.sqrt(2000000 / (innerWidth * innerHeight)),
      )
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
if (gpu) for (const actor of zombies) skinMob(actor)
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
const viewModel = hands(hero)
const wave = pulseEffect(scene),
  origin = new T.Vector3()
const jump = jumpState(),
  beam = swordBeam(scene)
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
const preview = ['ben-den', 'surround'].includes(map) ? map : null
if (preview === 'surround') {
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
      preview === 'surround'
        ? null
        : JSON.stringify({ clear: true, open: true, spawn: { x: 0, z: 45 } }),
    setItem() {},
    removeItem() {},
  }
const run = route(storage),
  street = alley(scene, run, gpu),
  hud = guide($, run, hero, play, preview === 'surround')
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
  pitch = -0.18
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
      if (gpu) skinMob(mob)
      return mob
    })
const enemies = () => (hero.p.z > 43 ? dockEnemies : zombies)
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
const metrics = $('#metrics')
let elapsed = 0,
  frames = 0
window.addEventListener('keydown', (e) => {
  if (paused) return
  if (e.code === 'KeyV' && !e.repeat) {
    fx.toggle()
    hud.notify(fx.enabled ? 'Hiệu ứng đầy đủ' : 'Hiệu ứng tối giản')
  }
  if (e.code === 'KeyF' && !e.repeat) metrics.hidden = !metrics.hidden
})
let queued = -1,
  wait = 0,
  freeze = 0
function use() {
  if (!paused && !over && !jump.airborne) {
    hud.interact()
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
    if (mob.hp) pose(mob, mob.poseTime, mob.poseDistance / mob.poseTime)
    mob.poseTime = mob.poseDistance = 0
  }
}
function pause(msg) {
  look.reset(yaw, pitch)
  paused = !!msg
  frames = elapsed = 0
  if (paused && document.pointerLockElement === canvas)
    document.exitPointerLock()
  menu.hidden = !paused
  $('main').inert = paused
  if (paused) panel.show(msg, starting)
  $('#go').hidden = over
  controls.reset()
  queued = -1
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
  if (k === 4 && boltCD > 0) return
  if (k === 3 && cooldown > 0) return
  if (attack > 0 || dodge > 0 || hero.stun > 0 || casting > 0) {
    queued = k
    wait = k === 1 && attack && !heavy ? attack + 0.08 : 0.155
    return
  }
  awake = true
  audio()
  if (k === 4) {
    const shot = aimShot(cam, hero, enemies(), street.walls)
    boltCD = boltRecharge
    recoil = 0.31
    beam.fire(shot)
    if (shot.target) {
      damage(shot.target, 2, hero, true)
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
    play(740, 0.25, 0.18)
    return
  }
  if (k === 3) {
    cooldown = recharge
    casting = 0.42
    origin.copy(hero.p)
    repel(hero, enemies(), hero.p.z > 43 ? dockBounds : bounds)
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
  if (!heavy) combo *= -1
  attack = duration(heavy)
  play(heavy ? 360 : 580, 0.26, 0.2)
  let target = enemies()
    .filter((a) => a.hp > 0 && hero.p.distanceTo(a.p) < 3.25)
    .sort((a, b) => hero.p.distanceTo(a.p) - hero.p.distanceTo(b.p))[0]
  aim =
    target && !prefs.first
      ? atan2(hero.p.x - target.p.x, hero.p.z - target.p.z)
      : yaw
}
function damage(a, n, from, ranged = false) {
  a.hp = max(0, a.hp - n)
  a.stun = a.z ? 0.36 : 0.16
  a.wind = 0
  shake = a.z ? 0.055 : 0.11
  if (a.z && !ranged) freeze = heavy ? 0.057 : 0.033
  play(a.z ? 135 : 93, 0.33, 0.52)
  let u = a.p.clone().sub(from.p).normalize()
  a.p.addScaledVector(u, n > 1 ? 0.84 : 0.32)
  fx.burst(a.p, 'hit')
  if (!a.z) $('#hurt').style.opacity = 1
}
function tick(d) {
  time += d
  jump.step(d, hero)
  boltCD = max(0, boltCD - d)
  recoil = max(0, recoil - d)
  hero.shot = Math.sin((Math.PI * recoil) / 0.31)
  beam.update(d)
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
  else if (attack || recoil)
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
    if (!prefs.first && !attack && !recoil && v > 0.05)
      turn(hero.root, atan2(-velocity.x, -velocity.z), 1 - Math.exp(-14 * d))
  }
  hero.stun = max(0, hero.stun - d)
  hero.cd -= d
  const before = attack
  attack = max(0, attack - d)
  dodge = max(0, dodge - d)
  if (crossedContact(before, attack, heavy)) {
    for (let a of enemies()) {
      let l = hero.p.distanceTo(a.p),
        b = atan2(hero.p.x - a.p.x, hero.p.z - a.p.z)
      const power = hitPower(l, b - hero.root.rotation.y, heavy)
      if (a.hp && power) damage(a, power, hero)
    }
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
    awake: awake && hero.p.z < 61,
    dodge,
    damage,
    turn,
    pose: queuePose,
    bounds: hero.p.z > 43 ? dockBounds : bounds,
    fx,
    perfect() {
      fx.burst(hero.p, 'perfect')
      hud.notify('Né hoàn hảo', 0.65)
      play(1240, 0.36, 0.3)
      freeze = 0.072
    },
  })
  constrain(hero.p, prev, run.state.open)
  fx.update(d, prefs.first ? 0 : attack, heavy, combo, dodge)
  if (!hero.hp && hero.p.z > 43) {
    hero.hp = 100
    hero.p.set(0, -4.8, 40)
    velocity.set(0, 0, 0)
    run.save(hero.p)
    hud.notify('Đã hồi sức ở Tạp hóa Cô Ba', 2)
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
function refreshHud(d) {
  let remaining = enemies().filter((a) => a.hp).length
  if (hero.p.z > 43 && !run.state.pierClear && !remaining) {
    run.state.pierClear = true
    run.save(hero.p)
    hud.notify('Bến đã sạch • Qua cầu bật đèn', 2.2)
  }
  showText('#bolt i', boltCD ? boltCD.toFixed(1) : '')
  showText('#pulse i', cooldown ? cooldown.toFixed(1) : '')
  showText('#dash i', hero.cd > 0 ? hero.cd.toFixed(1) : '')
  $('#hp').style.width = hero.hp + '%'
  showText('#num', String(hero.hp))
  $('#hurt').style.opacity = max(0, +$('#hurt').style.opacity - 2 * d)
  if (!remaining && !run.state.clear) {
    run.state.clear = true
    run.save(hero.p)
    hud.notify('Đã dọn sạch sân thượng • Tìm cửa Hẻm 17', 2.2)
  }
  for (const mob of dockEnemies)
    mob.root.visible =
      run.state.open && hero.p.z > 29 && (mob.hp > 0 || mob.death <= 0.38)
  street.update(time)
  hud.update(remaining, yaw, awake, controls.mouseActive)
}
let starting = true,
  last = performance.now()
function frame(t) {
  let d = clamp((t - last) * 0.001, 0.0001, 0.18)
  last = t
  if (!paused) {
    if (keys.ArrowLeft || keys.ArrowRight)
      look.push(d * (keys.ArrowLeft ? -2 : 2), 0, prefs.first)
    ;[yaw, pitch] = look.step(yaw, pitch, d, prefs)
    let budget = d
    while (budget > 0 && !paused) {
      const step = min(budget, 1 / 45)
      budget -= step
      if (freeze > 0) freeze -= step
      else tick(step)
    }
    flushPoses()
    refreshHud(d)
    shake = follow(
      cam,
      sky,
      scene,
      hero,
      yaw,
      pitch,
      shake,
      d,
      street.walls,
      prefs,
    )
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
      if (!preview) pause('Trạm trú ẩn')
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
