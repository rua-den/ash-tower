import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { jumpState, aimShot, swordBeam } from '../src/combat/air.js'
import { advanceZombies } from '../src/combat/zombies.js'
for (const fps of [30, 60, 120]) {
  test('jump apex, recovery and no double-jump at ' + fps + ' Hz', () => {
    const state = jumpState(),
      hero = { p: new T.Vector3(0, -4.8, 45), body: new T.Group() }
    assert.ok(state.launch())
    let peak = 0
    for (let i = 0; i < fps; i++) {
      state.step(1 / fps, hero)
      peak = Math.max(peak, hero.body.position.y)
      if (i === Math.floor(fps * 0.3)) assert.equal(state.launch(), false)
    }
    assert.ok(peak > 1.09 && peak <= 1.1)
    assert.equal(hero.body.position.y, 0)
    assert.equal(hero.p.y, -4.8)
    assert.ok(state.launch())
  })
}
test('only the upper part of a jump clears a lunge', () => {
  for (const lift of [0, 0.4, 0.87, 1.1]) {
    let hits = 0
    const hero = { p: new T.Vector3(), lift },
      mob = { p: new T.Vector3(0, 0, 1), hp: 3, stun: 0, cd: 0, wind: 0.01 }
    advanceZombies({
      hero,
      zombies: [mob],
      d: 0.02,
      awake: true,
      dodge: 0,
      damage() {
        hits++
      },
      turn() {},
      pose() {},
      bounds() {},
      fx: {},
    })
    assert.equal(hits, lift > 0.86 ? 0 : 1)
  }
})
const mob = (x, z, hp = 3) => ({ p: new T.Vector3(x, 0, z), hp })
for (const first of [true, false]) {
  test(
    'ranged aim blocks cover and selects nearest living enemy, first=' + first,
    () => {
      const camera = new T.PerspectiveCamera()
      const hero = mob(0, 0),
        near = mob(0, -5),
        far = mob(0, -12)
      camera.position.set(first ? 0 : 0.78, 1.6, first ? 0 : 3.66)
      camera.lookAt(0, 1.22, -5)
      const shot = (mobs, walls = []) => aimShot(camera, hero, mobs, walls)
      assert.equal(shot([far, near]).target, near)
      assert.equal(shot([mob(0, -1, 0), near]).target, near)
      assert.equal(shot([mob(0, 1), mob(4, -5), mob(0, -17)]).target, null)
      const wall = new T.Box3(
        new T.Vector3(-2, -1, -3),
        new T.Vector3(2, 3, -2),
      )
      assert.equal(shot([near], [wall]).target, null)
      assert.ok(shot([]).end.distanceTo(shot([]).origin) <= 16.0001)
      const scene = new T.Scene(),
        beam = swordBeam(scene)
      beam.fire(shot([near]))
      assert.ok(scene.children[0].visible)
      beam.update(0.2)
      assert.ok(!scene.children[0].visible)
    },
  )
}
test('third person cannot shoot past cover between hand and crosshair', () => {
  const cam = new T.PerspectiveCamera()
  cam.position.set(0.78, 1.6, 3.66)
  cam.lookAt(0, 1.22, -7)
  const wall = new T.Box3(
    new T.Vector3(-0.1, 0, -1),
    new T.Vector3(0.1, 2, -0.6),
  )
  assert.equal(aimShot(cam, mob(0, 0), [mob(0, -7)], [wall]).target, null)
})
