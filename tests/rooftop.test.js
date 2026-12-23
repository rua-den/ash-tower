import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { swing, duration, hitPower } from '../src/combat/rules.js'
import { effects } from '../src/vfx/effects.js'
import { advanceZombies } from '../src/combat/zombies.js'
import { bounds } from '../src/world/roof.js'

test('slash only reaches enemies inside the front arc', () => {
  assert.equal(hitPower(2.35, 0, false), 1)
  assert.equal(hitPower(1, Math.PI, false), 0)
  assert.equal(hitPower(2.36, 0, false), 0)
})
test('spin reaches behind but respects the radius', () => {
  assert.equal(hitPower(2.84, Math.PI, true), 2)
  assert.equal(hitPower(2.86, 0, true), 0)
})
test('a defeated zombie emits ash once', () => {
  let count = 0
  const dead = { hp: 0, body: new T.Group(), root: new T.Group(), death: 0 }
  for (let i = 0; i < 120; i++)
    advanceZombies({
      zombies: [dead],
      d: 1 / 60,
      fx: {
        burst(_, kind) {
          assert.equal(kind, 'ash')
          count++
        },
      },
    })
  assert.equal(count, 1)
  assert.equal(dead.root.visible, false)
})
test('the roof keeps the actor inside the parapet', () => {
  const hero = { p: new T.Vector3(-20, 0, 30) }
  bounds(hero)
  assert.ok(Math.abs(hero.p.x) < 12 && Math.abs(hero.p.z) < 12)
})
for (const compact of [true, false])
  test('VFX reuse geometry and expire, compact=' + compact, () => {
    const scene = new T.Scene(),
      root = new T.Group(),
      hero = { root, p: root.position }
    const fx = effects(scene, hero, compact)
    const size = scene.children.length
    for (const heavy of [false, true]) {
      let last = 0
      for (let i = 0; i <= 60; i++) {
        const remaining = duration(heavy) * (1 - i / 60)
        const { q } = swing(remaining, heavy)
        assert.ok(q >= last && q <= 1)
        last = q
        fx.update(1 / 60, remaining, heavy, 1, 0.1)
        if (i === 22) assert.ok(root.children.every((o) => o.visible))
        for (const o of root.children)
          assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
      }
    }
    for (let i = 0; i < 30; i++) fx.burst(hero.p, i % 2 ? 'ash' : 'hit')
    for (let i = 0; i < 100; i++) fx.update(1 / 60, 0, false, 1, 0)
    assert.equal(scene.children.length, size)
    assert.ok(root.children.every((o) => !o.visible))
    assert.ok(
      scene.children
        .filter((o) => o.life !== undefined)
        .every((o) => !o.visible),
    )
  })

test('sword sparks start at particle scale on the first rendered frame', () => {
  const scene = new T.Scene(),
    root = new T.Group(),
    sword = new T.Bone()
  root.add(sword)
  scene.add(root)
  const fx = effects(
    scene,
    { root, sword, p: root.position, animate: true },
    true,
  )
  fx.update(1 / 60, 0.3, false, -1, 0)
  sword.rotation.z = 0.24
  fx.update(1 / 60, 0.28, false, -1, 0)
  const sparks = scene.children.filter(
    (o) => o.visible && o.geometry?.type === 'OctahedronGeometry',
  )
  assert.ok(sparks.length > 0)
  assert.ok(sparks.every((o) => o.scale.x < 0.02 && o.scale.y <= 0.21))
})
