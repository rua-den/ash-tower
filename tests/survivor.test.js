import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from '../vendor/three/GLTFLoader.js'
import { Vector3 } from '../vendor/three/three.js'
import { survivor } from '../src/actors/survivor.js'

// Parse the shipping GLB. Only image decoding is stubbed in Node.
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({
  width: 1672,
  height: 941,
  close() {},
})
const bytes = await readFile(
  new URL('../assets/models/survivor.glb', import.meta.url),
)
const model = await new GLTFLoader().parseAsync(
  Uint8Array.from(bytes).buffer,
  '',
)
test('Survivor has weighted skin, looping locomotion and sword socket', () => {
  const mesh = model.scene.getObjectByName('SurvivorV1')
  assert.equal(mesh.skeleton.bones.length, 18)
  assert.equal(mesh.skeleton.getBoneByName('Sword').parent.name, 'HandR')
  assert.deepEqual(model.animations.map((c) => c.name).sort(), [
    'BrakeL',
    'BrakeR',
    'Idle',
    'PivotL',
    'PivotR',
    'Run',
    'SlashL',
    'SlashR',
    'Sprint',
    'Walk',
  ])
  for (const clip of model.animations.filter((c) =>
    /^(Idle|Walk|Run|Sprint)$/.test(c.name),
  ))
    for (const t of clip.tracks) {
      const n = t.getValueSize()
      for (let i = 0; i < n; i++)
        assert.ok(Math.abs(t.values[i] - t.values.at(i - n)) < 0.0001, t.name)
    }
  const weights = mesh.geometry.attributes.skinWeight
  for (let i = 0; i < weights.count; i++)
    assert.ok(Math.abs(weights.getX(i) + weights.getY(i) - 1) < 0.0001)
})
for (const fps of [30, 60, 120])
  test('Survivor transitions and contact at ' + fps + ' Hz', () => {
    const a = { ...survivor(model), gait: 0, stun: 0 }
    const foot = a.rig.getBoneByName('FootL')
    const v = new Vector3()
    let min = 1,
      max = -1,
      reach = 0
    for (let i = 0; i < fps * 6; i++) {
      const t = i / fps
      a.animate(a, 1 / fps, t < 1 ? 0 : t < 2 ? 2.5 : t < 3 ? 5.8 : 0, {
        heavy: t >= 4,
        combo: 1,
        attack:
          t >= 4 ? Math.max(0, 4.78 - t) : t >= 3 ? Math.max(0, 3.43 - t) : 0,
        dodge: t >= 5 ? Math.max(0, 5.32 - t) : 0,
      })
      a.body.updateMatrixWorld(true)
      assert.ok(
        a.rig.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)),
      )
      if (t > 2.3 && t < 3) {
        foot.getWorldPosition(v)
        min = Math.min(min, v.z)
        max = Math.max(max, v.z)
      }
      if (t >= 3 && t < 3.43)
        reach = Math.max(reach, -a.sword.localToWorld(v.set(0, 1.355, 0)).z)
    }
    assert.ok(max - min > 0.52)
    assert.ok(reach > 1.6)
    assert.ok(Math.abs(foot.getWorldPosition(v).y - 0.084) < 0.02)
  })

test('normal joystick speed has two distinct foot strikes, airborne recovery and a trailing guard', () => {
  const a = { ...survivor(model), stun: 0, gait: 0 }
  const feet = ['FootL', 'FootR'].map((name) => a.rig.getBoneByName(name))
  const points = [new Vector3(), new Vector3()]
  const lifted = [false, false]
  let flight = false
  for (let i = 0; i < 150; i++) {
    a.animate(a, 1 / 60, 3.45, { attack: 0, heavy: false, combo: 1, dodge: 0 })
    if (i < 60) continue
    feet.forEach((f, j) => f.getWorldPosition(points[j]))
    for (const j of [0, 1])
      if (points[j].y > 0.38 && points[1 - j].y < 0.11) lifted[j] = true
    if (points.every((v) => v.y > 0.15)) flight = true
    const tip = a.sword.localToWorld(new Vector3(0, 1.355, 0))
    assert.ok(tip.x > 0.6 && tip.z > 0.5 && tip.y > 0.18)
  }
  assert.ok(flight && lifted.every(Boolean))
})
test('normal cuts pass through the front in opposite directions and stay linked', () => {
  const a = { ...survivor(model), stun: 0, gait: 0 }
  let previous
  for (const combo of [-1, 1]) {
    const tips = []
    for (let i = 0; i <= 50; i++) {
      a.animate(a, 0.43 / 50, 0, {
        attack: 0.43 * (1 - i / 50),
        heavy: false,
        combo,
        dodge: 0,
      })
      const tip = a.sword.localToWorld(new Vector3(0, 1.355, 0))
      if (i === 0 && previous) assert.ok(previous.distanceTo(tip) < 0.1)
      tips.push(tip)
      previous = tip
    }
    assert.ok(tips[10].x * combo < -1.2 && tips[34].x * combo > 1.2)
    assert.ok((tips[34].y - tips[10].y) * combo > 1)
    assert.ok(tips[20].z < -1.7 && Math.abs(tips[20].x) < 0.4)
  }
})

for (const [speed, length] of [
  [3.45, 2.3],
  [5.7, 3.1],
])
  test('stance foot stays planted at ' + speed + ' m/s', () => {
    const a = { ...survivor(model), gait: speed, stun: 0 }
    const foot = a.rig.getBoneByName('FootR')
    const at = new Vector3()
    const positions = []
    for (let i = 1; i <= 19; i++) {
      a.animate(a, length / speed / 100, speed, {
        attack: 0,
        heavy: false,
        combo: 1,
        dodge: 0,
      })
      if (i >= 7 && i <= 16) {
        foot.getWorldPosition(at)
        positions.push(at.z - (i * length) / 100)
        assert.ok(Math.abs(at.y - 0.084) < 0.012)
      }
    }
    assert.ok(Math.max(...positions) - Math.min(...positions) < 0.012)
    const phase = a.phase
    a.animate(a, 0.05, 0, { attack: 0, heavy: false, combo: 1, dodge: 0 })
    assert.equal(a.phase, phase)
  })

test('view arms contain only the glove and forearm, with UVs in grip space', async () => {
  const { forearm } = await import('../src/render/hands.js')
  const mesh = model.scene.getObjectByName('SurvivorV1')
  for (const k of ['L', 'R']) {
    const g = forearm(mesh, k)
    g.computeBoundingBox()
    assert.ok(g.attributes.position.count > 300)
    assert.equal(g.attributes.uv.count, g.attributes.position.count)
    assert.ok(g.boundingBox.max.y < 0.45 && g.boundingBox.min.y > -0.12)
  }
})
test('software skin matches three on a transformed moving character', async () => {
  const { skinPositions } = await import('../src/render/skin.js')
  const a = { ...survivor(model), gait: 2, stun: 0 }
  const m = a.body.getObjectByName('SurvivorV1'),
    v = new Vector3()
  a.body.position.set(-5, -4.8, 55)
  a.body.rotation.y = 2.6
  for (const cast of [0, 0.84, 0.5, 0.01]) {
    a.cast = cast
    a.animate(a, 0.02, 4, { attack: 0, heavy: false, combo: 1, dodge: 0 })
    a.body.updateMatrixWorld(true)
    const buffer = skinPositions(m)
    for (let i = 0; i < m.geometry.attributes.position.count; i += 23) {
      m.applyBoneTransform(
        i,
        v.fromBufferAttribute(m.geometry.attributes.position, i),
      )
      assert.ok(v.distanceTo(new Vector3().fromArray(buffer, i * 3)) < 0.00001)
    }
  }
  a.body.position.set(0, 0, 0)
  a.body.rotation.y = 0
})

for (const fps of [30, 60, 120])
  test(
    'braking settles and pivots bank in opposite directions at ' + fps + ' Hz',
    () => {
      function sample(dir) {
        const a = { ...survivor(model), gait: 3.45, stun: 0, turnRate: 0 }
        const state = { attack: 0, dodge: 0, combo: 1, heavy: false }
        const hips = a.rig.getBoneByName('Hips')
        for (let i = 0; i < fps; i++) a.animate(a, 1 / fps, 3.45, state)
        a.turnRate = dir * 9
        for (let i = 0; i < Math.round(fps * 0.18); i++)
          a.animate(a, 1 / fps, 3.45, state)
        const bank = a.ch.rotation.z
        a.turnRate = 0
        let low = 1
        for (let i = 0; i < fps; i++) {
          a.animate(a, 1 / fps, 0, state)
          low = Math.min(low, hips.position.y)
        }
        assert.ok(hips.position.y - low > 0.085)
        assert.ok(Math.abs(hips.position.y - 0.915) < 0.008)
        return bank
      }
      assert.ok(sample(1) * sample(-1) < 0)
    },
  )

test('a running double slash preserves alternating leg motion through contact', () => {
  const a = { ...survivor(model), stun: 0, gait: 3.45 }
  let low = 2,
    high = 0,
    contacts = 0
  for (let i = 0; i < 52; i++) {
    a.animate(a, 1 / 60, 3.45, {
      attack: 0.43 - (i % 26) / 60,
      combo: i < 26 ? -1 : 1,
      heavy: false,
      dodge: 0,
    })
    const y = a.rig.getBoneByName('FootR').getWorldPosition(new Vector3()).y
    if (a.cut.weight > 0.9) {
      low = Math.min(low, y)
      high = Math.max(high, y)
    }
    if (
      i % 26 === 10 &&
      a.sword.localToWorld(new Vector3(0, 1.355, 0)).z < -1.6
    )
      contacts++
  }
  assert.equal(contacts, 2)
  assert.ok(high - low > 0.28)
})

test('sword stays aligned to knuckles in idle, sprint and alternating slashes', () => {
  const a = { ...survivor(model), weapon: 'sword', stun: 0, gait: 0 }
  for (let i = 0; i < 180; i++) {
    a.animate(a, 1 / 60, i > 15 ? 5.7 : 0, {
      attack: i >= 60 ? 0.43 - (i % 26) / 60 : 0,
      heavy: false,
      combo: i % 52 < 26 ? 1 : -1,
      dodge: 0,
    })
    const wrist = a.rig.getBoneByName('HandR')
    assert.ok(2 * Math.acos(Math.min(1, Math.abs(wrist.quaternion.w))) <= 0.591)
    const axis = new Vector3(0, 1, 0).applyQuaternion(a.sword.quaternion)
    assert.ok(axis.distanceTo(new Vector3(0, 0, -1)) < 1e-5)
  }
})
test('FPS glove axis tracks hilt during sword cuts in portrait and landscape', async () => {
  const { hands } = await import('../src/render/hands.js')
  const a = { ...survivor(model), weapon: 'sword', phase: 0, gait: 4 }
  const view = hands(a)
  const [, right, socket] = view.scene.children
  for (const aspect of [0.48, 1.78])
    for (const combo of [-1, 1])
      for (let i = 0; i < 26; i++) {
        view.update(aspect, i / 60, 0.43 - i / 60, combo, false, 0, 0)
        const blade = new Vector3(0, 1, 0).applyQuaternion(socket.quaternion)
        const grip = new Vector3(0, 0, -1).applyQuaternion(right.quaternion)
        assert.ok(blade.distanceTo(grip) < 1e-6)
        assert.ok(right.position.distanceTo(socket.position) < 1e-6)
      }
})

for (const hz of [30, 60, 120])
  test(
    'Blender upper body and FPS gear share pose while moving at ' + hz + ' Hz',
    async () => {
      const { hands } = await import('../src/render/hands.js')
      const { sequence, supplies } = await import('../src/combat/loadout.js')
      const { supportPoint, articulate, rack } =
        await import('../src/actors/gear.js')
      const { activePose } = await import('../src/actors/weapon-motion.js')
      const stock = supplies({ mag: 3 }),
        q = sequence(stock)
      const a = {
        ...survivor(model),
        phase: 0,
        stun: 0,
        gait: 0,
        motion: q.pose,
        stock,
      }
      const view = hands(a),
        select = rack(a.sword)
      const [left, , socket] = view.scene.children
      for (const [weapon, action, part] of [
        ['ak', 'reload', 'mag'],
        ['book', 'book', 'recto'],
        ['bow', 'bow', 'arrow'],
      ]) {
        a.weapon = weapon
        select(weapon)
        assert.ok(q.start(action))
        let gap = 0
        for (let i = 0; i < 2 * hz && q.kind; i++) {
          q.step(1 / hz)
          a.animate(a, 1 / hz, i < hz * 0.2 ? 0 : 3.45, {
            attack: 0,
            heavy: false,
            combo: 1,
            dodge: 0,
          })
          const pose = activePose(a)
          articulate(a.sword, weapon, pose, stock)
          const palm = a.rig
            .getBoneByName('HandL')
            .localToWorld(new Vector3(0.017, -0.087, -0.014))
          const target = a.sword.localToWorld(
            supportPoint(new Vector3(), weapon, pose),
          )
          gap = Math.max(gap, palm.distanceTo(target))
          for (const aspect of [0.46, 1.78]) {
            view.update(aspect, i / hz, 0, 1, false, 0, 0)
            const support = socket.localToWorld(
              supportPoint(new Vector3(), weapon, pose),
            )
            if (weapon !== 'book')
              assert.ok(support.distanceTo(left.position) < 1e-6)
            else
              assert.ok(
                Math.hypot(left.position.x, left.position.y) > 0.085,
                'glove over crosshair',
              )
            const fp = socket.getObjectByName(part),
              tp = a.sword.getObjectByName(part)
            assert.equal(fp.visible, tp.visible)
            assert.ok(fp.position.distanceTo(tp.position) < 1e-7)
            if (weapon === 'book') {
              const center = socket
                .getObjectByName('rune')
                .localToWorld(new Vector3(0, 0.18, 0))
              assert.ok(
                Math.hypot(center.x, center.y) > 0.06,
                'rune over crosshair',
              )
            }
          }
        }
        assert.ok(gap < 0.065, weapon + ' palm error ' + gap)
      }
      // Keep the shared shipping rig clean for the next test case.
      for (const o of [...a.sword.children]) o.removeFromParent()
    },
  )
