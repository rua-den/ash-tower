import * as T from '../vendor/three/three.js'
import { sin, cos, hypot, min, max, atan2, clamp } from './core/math.js'
import { software } from './render/software.js'
import { buildRoof, bounds } from './world/roof.js'
import { actor } from './actors/rig.js'
import { pose as animate } from './actors/motion.js'
import { audio, play, bindSound } from './core/audio.js'
import { bindControls } from './input/controls.js'
import { effects } from './vfx/effects.js'
import { follow } from './render/camera.js'
import { advanceZombies } from './combat/zombies.js'
import { duration, hitPower } from './combat/rules.js'
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  gpu = canvas.getContext('webgl2', { antialias: true }),
  renderer = gpu
    ? new T.WebGLRenderer({ canvas: canvas, context: gpu })
    : software(canvas),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.04, 200)
window.onresize = () => {
  renderer.setPixelRatio(
    min(
      devicePixelRatio,
      1.65,
      Math.sqrt(2400000 / (innerWidth * innerHeight)),
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
window.onresize()
const sky = buildRoof(scene)
const hero = actor(scene, 0, 0, -9),
  zombies = [
    actor(scene, 1, -6, -5),
    actor(scene, 2, 7, -1),
    actor(scene, 3, -3, 6),
    actor(scene, 4, 6, 9),
  ],
  keys = {},
  menu = $('section')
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
  shake = 0,
  hitApplied = 0

const fx = effects(scene, hero, !gpu || matchMedia('(pointer:coarse)').matches)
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
  rotate(x, y) {
    yaw -= x
    pitch = clamp(pitch - y, -0.88, 0.39)
  },
})
const move = () => controls.move(yaw)
function pose(a, d, speed) {
  animate(a, d, speed, { time, attack, heavy, combo, dodge })
}
function pause(msg) {
  paused = !!msg
  if (paused && document.pointerLockElement === canvas)
    document.exitPointerLock()
  menu.hidden = !paused
  $('h1').textContent = msg
  $('#go').hidden = over
  controls.reset()
}
$('#pause').onclick = () => pause('Tạm dừng')
$('#go').onclick = () => {
  pause('')
  controls.resume()
}
$('#reset').onclick = () => location.reload()
window.onblur = () => {
  if (awake && !paused) pause('Tạm dừng')
}
function turn(o, t, k) {
  o.rotation.y += atan2(sin(t - o.rotation.y), cos(t - o.rotation.y)) * k
}
function action(k) {
  if (paused || over || attack > 0 || dodge > 0 || hero.stun > 0) return
  awake = true
  audio()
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
  combo *= -1
  attack = duration(heavy)
  hitApplied = 0
  play(heavy ? 360 : 580, 0.26, 0.2)
  let target = zombies
    .filter((a) => a.hp > 0 && hero.p.distanceTo(a.p) < 3.25)
    .sort((a, b) => hero.p.distanceTo(a.p) - hero.p.distanceTo(b.p))[0]
  aim = target ? atan2(hero.p.x - target.p.x, hero.p.z - target.p.z) : yaw
}
function damage(a, n, from) {
  a.hp = max(0, a.hp - n)
  a.stun = a.z ? 0.36 : 0.16
  a.wind = 0
  shake = a.z ? 0.055 : 0.11
  play(a.z ? 135 : 93, 0.33, 0.52)
  let u = a.p.clone().sub(from.p).normalize()
  a.p.addScaledVector(u, n > 1 ? 0.84 : 0.32)
  fx.burst(a.p, 'hit')
  if (!a.z) $('#hurt').style.opacity = 1
}
function tick(d) {
  time += d
  let [x, z] = move(),
    v = hypot(x, z),
    speed = keys.ShiftLeft ? 5.7 : 3.45
  if (v > 0.1) awake = true
  if (attack) turn(hero.root, aim, 1 - Math.exp(-26 * d))
  if (keys.ArrowLeft || keys.ArrowRight) yaw += d * (keys.ArrowLeft ? 2 : -2)
  if (dodge > 0) {
    hero.p.x += dx * d * 8
    hero.p.z += dz * d * 8
  } else if (v > 0.05 && !hero.stun) {
    hero.p.x += x * d * speed
    hero.p.z += z * d * speed
    if (!attack) turn(hero.root, atan2(-x, -z), 1 - Math.exp(-16 * d))
  }
  hero.stun = max(0, hero.stun - d)
  hero.cd -= d
  attack = max(0, attack - d)
  dodge = max(0, dodge - d)
  if (attack && !hitApplied && attack < (heavy ? 0.44 : 0.259)) {
    hitApplied = 1
    for (let a of zombies) {
      let l = hero.p.distanceTo(a.p),
        b = atan2(hero.p.x - a.p.x, hero.p.z - a.p.z)
      const power = hitPower(l, b - hero.root.rotation.y, heavy)
      if (a.hp && power) damage(a, power, hero)
    }
  }
  pose(hero, d, v * speed)
  advanceZombies({
    hero,
    zombies,
    d,
    awake,
    dodge,
    damage,
    turn,
    pose,
    bounds,
    fx,
  })
  bounds(hero)
  fx.update(d, attack, heavy, combo, dodge)
  let remaining = zombies.filter((a) => a.hp).length
  $('#hp').style.width = hero.hp + '%'
  $('#num').textContent = hero.hp
  $('#score').textContent = 'Zombie  ' + (4 - remaining) + ' / 4'
  $('#hurt').style.opacity = max(0, +$('#hurt').style.opacity - 2 * d)
  $('#note').textContent =
    !controls.mouseActive && matchMedia('(pointer:fine)').matches
      ? 'Bấm vào sân để điều khiển camera'
      : awake
        ? ''
        : 'Xoay lại phía sau để tìm zombie'

  if (!remaining) victory += d
  if (!hero.hp || victory > 1.3) {
    over = true
    pause(hero.hp ? 'Đã dọn sạch sân thượng' : 'Bạn đã gục ngã')
  }
}
let victory = 0
let last = performance.now()
function frame(t) {
  let d = clamp((t - last) * 0.001, 0.0001, 0.055)
  last = t
  if (!paused) {
    tick(d)
    shake = follow(cam, sky, scene, hero, yaw, pitch, shake, d)
    renderer.render(scene, cam)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
