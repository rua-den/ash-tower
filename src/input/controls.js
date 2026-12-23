import { lookDelta } from '../ui/hub.js'
import { sin, cos, hypot, max } from '../core/math.js'
// Never bind Ctrl: with W held it closes the tab, and a page cannot block that.
export const actionKeys = {
  KeyJ: 1,
  KeyK: 2,
  KeyQ: 3,
  KeyL: 0,
  KeyX: 0,
  KeyR: 4,
  Space: 5,
}
export function bindControls({
  canvas,
  $,
  keys,
  action,
  audio,
  pause,
  isPaused,
  isOver,
  rotate,
  prefs,
  toggleView,
}) {
  let firing = false
  let mouseActive = false,
    locked = false,
    drag,
    sprint = false,
    joyX = 0,
    joyY = 0
  function reset() {
    firing = false
    drag = null
    sprint = false
    joyX = joyY = 0
    $('#stick').style.transform = ''
    for (const key in keys) keys[key] = false
  }
  function move(yaw) {
    let x = +!!keys.KeyD - !!keys.KeyA + joyX,
      z = +!!keys.KeyS - !!keys.KeyW + joyY,
      n = max(1, hypot(x, z))
    return [
      (x * cos(yaw) + z * sin(yaw)) / n,
      (z * cos(yaw) - x * sin(yaw)) / n,
    ]
  }
  window.onkeydown = (e) => {
    if (e.code === 'Escape' && !isOver()) {
      if (!isPaused()) pause('Tạm dừng')
      return
    }
    if (isPaused()) return
    keys[e.code] = true
    if (e.code === 'Space') e.preventDefault()
    if (e.repeat) return
    audio()
    if (e.code === 'KeyC') toggleView()
    const id = actionKeys[e.code]
    if (id != null) action(id)
  }
  window.onkeyup = (e) => (keys[e.code] = false)
  for (let [i, n] of ['dash', 'hit', 'spin', 'pulse', 'bolt', 'jump'].entries())
    $('#' + n).onpointerdown = () => action(i)

  $('#hit').onpointerdown = (e) => {
    $('#hit').setPointerCapture(e.pointerId)
    firing = true
    action(1)
  }
  $('#hit').onlostpointercapture = () => {
    firing = false
  }
  window.addEventListener('pointerup', (e) => {
    if (e.button === 0) firing = false
  })
  window.addEventListener('pointercancel', () => {
    firing = false
  })
  function captureMouse() {
    mouseActive = true
    try {
      canvas.requestPointerLock?.()?.catch(() => {})
    } catch {}
  }
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = locked
    locked = document.pointerLockElement === canvas
    if (locked && isPaused()) document.exitPointerLock()
    if (wasLocked && !locked && !isPaused()) pause('Tạm dừng')
  })
  function look(x, y, touch = false) {
    rotate(...lookDelta(prefs, x, y, touch))
  }
  document.addEventListener('mousemove', (e) => {
    if (!isPaused() && mouseActive && (locked || e.target === canvas) && !drag)
      look(e.movementX * 0.0036, e.movementY * 0.0031)
  })
  canvas.onpointerdown = (e) => {
    if (isPaused()) return
    audio()
    if (e.pointerType === 'mouse') {
      if (!mouseActive) {
        captureMouse()
        return
      }
      if (e.button === 0) firing = true
      if (e.button === 0 || e.button === 2) action(e.button === 2 ? 2 : 1)
      return
    }
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    look(
      ((e.clientX - drag.x) * 5) / max(innerWidth, 560),
      ((e.clientY - drag.y) * 2.1) / max(innerHeight, 540),
      true,
    )
    drag.x = e.clientX
    drag.y = e.clientY
  }
  canvas.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  const pad = $('#pad')
  pad.onpointerdown = (e) => {
    audio()
    pad.setPointerCapture(e.pointerId)
    pad.onpointermove(e)
  }
  pad.onpointermove = (e) => {
    if (!pad.hasPointerCapture(e.pointerId)) return
    let b = pad.getBoundingClientRect(),
      x = e.clientX - b.x - 48,
      y = e.clientY - b.y - 48,
      l = max(32, hypot(x, y))
    sprint = l > (sprint ? 38 : 44)
    joyX = x / l
    joyY = y / l
    $('#stick').style.transform =
      'translate(' + joyX * 32 + 'px,' + joyY * 32 + 'px)'
  }
  pad.onlostpointercapture = () => {
    sprint = false
    joyX = joyY = 0
    $('#stick').style.transform = ''
  }
  return {
    move,
    reset,
    get sprint() {
      return sprint
    },
    get firing() {
      return firing || keys.KeyJ
    },
    get mouseActive() {
      return mouseActive
    },
    resume() {
      if (matchMedia('(pointer:fine)').matches) captureMouse()
    },
  }
}
