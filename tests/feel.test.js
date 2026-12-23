import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'

// wardrobe.js loads a texture on import. Nothing here draws it.
globalThis.document = {
  createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
}
const { pose } = await import('../src/actors/motion.js')

// The skeleton of rig.js without its meshes.
function rigged(z) {
  const root = new T.Group(),
    bones = []
  const bone = (parent, x = 0, y = 0) => {
    const b = new T.Bone()
    b.position.set(x, y, 0)
    parent.add(b)
    bones.push(b)
    return b
  }
  const body = bone(root, 0, 0.93),
    ch = bone(body),
    neck = bone(ch, 0, 0.58),
    head = bone(neck, 0, 0.12)
  const legs = [],
    arms = []
  for (const s of [-1, 1]) {
    const thigh = bone(body, 0.114 * s),
      knee = bone(thigh, 0, -0.425),
      foot = bone(knee, 0, -0.421),
      arm = bone(ch, 0.254 * s, 0.444),
      el = bone(arm, 0, -0.319),
      hand = bone(el, 0, -0.31)
    legs.push({ thigh, knee, foot })
    arms.push({ arm, el, hand })
  }
  return {
    root,
    body,
    ch,
    neck,
    head,
    legs,
    arms,
    z,
    sword: z ? null : bone(arms[1].hand),
    streamers: [],
    rig: { bones },
    previous: bones.map((b) => b.quaternion.clone()),
    gait: 0,
    phase: 0,
    stun: 0,
    wind: 0,
    cd: 0,
  }
}
function run(a, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60)
    pose(a, 1 / 60, 0, { time: 1, attack: 0, dodge: 0, combo: 1 })
  a.root.updateMatrixWorld(true)
  const at = (b) => b.getWorldPosition(new T.Vector3())
  // Enemies face -z, so a larger z is further back.
  return {
    head: at(a.head),
    hands: a.arms.map(({ hand }) => at(hand)),
    feet: a.legs.map(({ foot }) => at(foot)),
    face: new T.Vector3(0, 0, -1).applyQuaternion(
      a.head.getWorldQuaternion(new T.Quaternion()),
    ),
  }
}

test('a struck enemy snaps back within the flinch', () => {
  const a = rigged(1)
  const idle = run(a, 1)
  a.flinch = 0.12
  const hit = run(a, 0.05)
  assert.ok(hit.head.z - idle.head.z > 0.2)
  a.flinch = 0
  assert.ok(run(a, 1).head.distanceTo(idle.head) < 0.01)
})

for (const [name, extra] of [
  ['mob', {}],
  ['bell keeper', { wave: { radius: 0 } }],
])
  test('a broken ' + name + ' slumps, then stands up again', () => {
    const a = Object.assign(rigged(2), extra)
    const idle = run(a, 1)
    a.stun = a.broken = 0.9
    const broken = run(a, 0.3)
    assert.ok(idle.head.y - broken.head.y > 0.3)
    assert.ok(broken.face.y < -0.7, 'head down')
    for (const [i, hand] of broken.hands.entries()) {
      const arm = a.arms[i].arm.getWorldPosition(new T.Vector3())
      assert.ok(arm.y - hand.y > 0.55, 'arms hang')
    }
    for (const foot of broken.feet) assert.ok(Math.abs(foot.y - 0.082) < 0.03)
    a.stun = a.broken = 0
    assert.ok(run(a, 1).head.distanceTo(idle.head) < 0.01)
  })

test('the hero pose ignores stagger timers', () => {
  const plain = rigged(0),
    staggered = Object.assign(rigged(0), { flinch: 0.12, broken: 0.9 })
  const expected = run(plain, 0.5),
    actual = run(staggered, 0.5)
  assert.deepEqual(actual, expected)
})

// Records the voices each cue starts.
const voices = []
const param = () => ({
  setValueAtTime(v) {
    this.value = v
  },
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
})
function node(kind) {
  return {
    kind,
    frequency: param(),
    gain: param(),
    connect: (to) => to,
    start() {
      voices.push(this)
    },
    stop() {},
  }
}
let clock
globalThis.window = globalThis
globalThis.AudioContext = class {
  sampleRate = 8000
  currentTime = 0
  destination = {}
  constructor() {
    clock = this
  }
  createGain = () => node('gain')
  createOscillator = () => node('tone')
  createBufferSource = () => node('noise')
  createBiquadFilter = () => node('filter')
  createBuffer = (channels, length) => ({
    sampleRate: 8000,
    getChannelData: () => new Float32Array(length),
  })
}
const { audio, cue, bindSound } = await import('../src/core/audio.js')
function heard(name) {
  voices.length = 0
  clock.currentTime += 1
  cue(name)
  return voices.map((v) => v.kind).join()
}

test('cues wait for the audio unlock, differ, and obey mute', () => {
  cue('hit')
  assert.equal(voices.length, 0)
  audio()
  assert.equal(heard('hit'), 'noise,tone')
  cue('hit')
  assert.equal(voices.length, 2, 'a crowd struck at once sounds once')
  assert.equal(heard('miss'), 'noise')
  assert.equal(heard('break'), 'tone,noise,tone,tone')
  assert.equal(heard('nothing'), '')
  const button = {}
  bindSound(() => button)
  button.onclick()
  assert.equal(heard('break'), '')
  button.onclick()
  assert.equal(heard('miss'), 'noise')
})
