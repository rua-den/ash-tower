import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { preferences, defaults, lookDelta } from '../src/ui/hub.js'
import { repel } from '../src/combat/pulse.js'
import { advanceZombies } from '../src/combat/zombies.js'
import { follow } from '../src/render/camera.js'
test('settings survive corrupt storage, clamp each axis and isolate touch sensitivity', () => {
  assert.deepEqual(preferences({ getItem: () => '{' }), defaults)
  const prefs = preferences({
    getItem: () =>
      JSON.stringify({
        horizontal: 55,
        vertical: 22,
        invert: true,
        shake: 200,
        fov: 0,
        first: 'bad',
        touch: 75,
      }),
  })
  assert.deepEqual(lookDelta(prefs, 1, 1, false), [0.55, -0.22])
  assert.deepEqual(lookDelta(prefs, 1, 1, true), [0.75, -0.75])
  assert.deepEqual([prefs.shake, prefs.fov, prefs.first], [100, 48, false])
})
test('first person excludes the player and never inherits spin or shake at zero', () => {
  const camera = new T.PerspectiveCamera(),
    scene = new T.Scene(),
    sky = new T.Group(),
    hero = {
      p: new T.Vector3(1, 0, 2),
      root: new T.Group(),
      body: new T.Group(),
    }
  for (const first of [false, true, false]) {
    follow(camera, sky, scene, hero, 0.5, 0, 1, 0.02, [], { first, shake: 0 })
    assert.equal(hero.root.visible, !first)
    assert.equal(camera.position.y, first ? 1.64 : 1.5)
    assert.equal(camera.rotation.y, 0.5)
  }
})
for (const fps of [30, 60, 120])
  test(
    'shockwave interrupts the lunge and respects range at ' + fps + ' Hz',
    () => {
      const hero = { p: new T.Vector3() },
        mob = { p: new T.Vector3(0, 0, -1), hp: 3, wind: 0.14, cd: 0 },
        far = { p: new T.Vector3(0, 0, 4.1), hp: 3, wind: 0.4 }
      const bounds = (a) => {
        a.p.z = Math.max(-3, a.p.z)
      }
      repel(hero, [mob, far], bounds)
      assert.equal(mob.wind, 0)
      assert.equal(far.wind, 0.4)
      for (let i = 0; i < fps * 0.5; i++)
        advanceZombies({
          hero,
          zombies: [mob],
          awake: true,
          d: 1 / fps,
          bounds,
          pose() {},
          fx: {},
        })
      assert.equal(mob.p.z, -3)
      assert.equal(mob.hp, 3)
      assert.ok(mob.stun > 0)
    },
  )
