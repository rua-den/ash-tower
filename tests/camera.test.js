import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { lookFilter, follow } from '../src/render/camera.js'
import { ground } from '../src/world/route.js'
import { effects } from '../src/vfx/effects.js'
import { defaults, preferences } from '../src/ui/hub.js'

for (const first of [false, true])
  for (const fps of [30, 60, 120]) {
    test(
      'look ' +
        (first ? '1P' : '3P') +
        ' at ' +
        fps +
        ' Hz handles yaw wrap, pitch stops and reset',
      () => {
        const prefs = { ...defaults, first, smoothing: 100 }
        let y = 3.1,
          p = 0
        const filter = lookFilter(y, p)
        filter.push(-0.8, -10, first)
        for (let i = 1; i <= fps; i++) {
          const prev = y
          ;[y, p] = filter.step(y, p, 1 / fps, prefs)
          assert.ok(y >= prev && y <= 3.9 + 1e-12 && p <= (first ? 1.18 : 0.39))
          if (i === fps / 10)
            assert.ok(
              Math.abs(
                y - (3.9 - 0.8 * Math.exp(-0.1 / (first ? 0.039 : 0.068))),
              ) < 1e-6,
            )
        }
        assert.ok(Math.abs(y - 3.9) < 1e-5)
        filter.push(2, 10, first)
        filter.reset(y, p)
        assert.deepEqual(filter.step(y, p, 1 / fps, prefs), [y, p])
        filter.push(0.25, 10, first)
        assert.deepEqual(
          filter.step(y, p, 1 / fps, { ...prefs, smoothing: 0 }),
          [y - 0.25, first ? -1.2 : -0.88],
        )
      },
    )
    test(
      'stairs ' +
        (first ? '1P' : '3P') +
        ' at ' +
        fps +
        ' Hz follows the slope without a snap',
      () => {
        const cam = new T.PerspectiveCamera(64, 16 / 9, 0.04, 200),
          sky = new T.Group(),
          scene = new T.Scene()
        const hero = {
          p: new T.Vector3(),
          root: new T.Group(),
          body: new T.Group(),
        }
        for (let i = 0; i < fps * 6; i++) {
          const z = 10 + Math.min(12, (i * 4) / fps)
          hero.p.set(0, ground(z), z)
          const last = cam.position.y
          follow(cam, sky, scene, hero, Math.PI, -0.25, 1, 1 / fps, [], {
            ...defaults,
            first,
          })
          assert.equal(cam.rotation.z, 0)
          if (i) assert.ok(Math.abs(cam.position.y - last) < 3 / fps)
          assert.ok(Math.abs(cam.userData.floor - hero.p.y) < 0.12)
        }
        assert.ok(Math.abs(cam.userData.floor + 4.8) < 1e-6)
      },
    )
  }
test('camera snaps inside the wall limit, then eases back without overshoot', () => {
  const cam = new T.PerspectiveCamera(64, 1.8, 0.04, 200),
    sky = new T.Group(),
    scene = new T.Scene()
  const hero = { p: new T.Vector3(), root: new T.Group(), body: new T.Group() }
  const wall = new T.Box3(new T.Vector3(-1, 0, 0.8), new T.Vector3(1, 3, 1))
  function frame(walls) {
    follow(cam, sky, scene, hero, 0, 0, 0, 1 / 60, walls, defaults)
    return cam.userData.range
  }
  const max = frame([])
  let last = frame([wall])
  assert.ok(last < 0.8 && !hero.body.visible)
  for (let i = 0; i < 80; i++) {
    const r = frame([])
    assert.ok(r >= last && r <= max)
    last = r
  }
  assert.ok(hero.body.visible && Math.abs(last - max) < 1e-4)
})
test('smoothing can be disabled and clamps invalid input', () => {
  for (const [requested, accepted] of [
    [-10, 0],
    [0, 0],
    [36, 36],
    [101, 100],
  ])
    assert.equal(
      preferences({ getItem: () => JSON.stringify({ smoothing: requested }) })
        .smoothing,
      accepted,
    )
})
test('one GPU particle batch handles four simultaneous hits and expires without hiding attack warnings', () => {
  const scene = new T.Scene(),
    root = new T.Group(),
    hero = { root, p: root.position }
  const fx = effects(scene, hero, false, true)
  const batches = scene.children.filter((o) => o.isInstancedMesh)
  assert.equal(batches.length, 1)
  fx.flush()
  const count = batches[0].count
  for (let i = 0; i < 4; i++) fx.burst(new T.Vector3(i, 0, 0), 'hit')
  fx.update(1 / 60, 0, false, 1, 0)
  fx.flush()
  assert.equal(batches[0].count, count + 64)
  assert.ok(batches[0].instanceMatrix.array.every(Number.isFinite))
  fx.toggle()
  const mob = { root: new T.Group(), wind: 0.3 }
  fx.warn(mob)
  fx.update(0.5, 0, false, 1, 0)
  fx.flush()
  assert.equal(batches[0].count, 0)
  assert.ok(mob.root.children[0].visible)
})
