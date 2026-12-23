import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { route, constrain, beacon } from '../src/world/route.js'
import { inside, gate, exit, arsenal } from '../src/world/depot.js'
import { gearModel, rack } from '../src/actors/gear.js'
import { aimShot } from '../src/combat/air.js'

test('signal unlocks two-way travel, pickups and equipped choice survive reload independently of backpack', () => {
  let value = JSON.stringify({
    clear: true,
    open: true,
    pierClear: true,
    bag: ['water', 'tin', 'kit'],
  })
  const db = { getItem: () => value, setItem: (_, v) => (value = v) }
  const r = route(db)
  const p = new T.Vector3(4, -4.8, 75)
  assert.equal(r.nearby(p), null)
  assert.equal(r.equip('ak', p), false)
  r.use(beacon)
  assert.equal(r.nearby(p), gate)
  r.use(p)
  assert.ok(inside(p))
  for (const w of arsenal.slice(1)) {
    p.set(w.x, -4.8, w.z)
    assert.equal(r.nearby(p), w)
    r.use(p)
    assert.equal(r.state.weapon, w.id)
    assert.equal(r.nearby(p), null)
  }
  assert.equal(r.equip('book', p), true)
  const again = route(db)
  assert.equal(again.state.weapon, 'book')
  assert.equal(again.state.gear.length, 4)
  assert.equal(again.state.bag.length, 3)
  assert.ok(inside(again.state.spawn))
  again.state.depotClear = true
  p.set(0, -4.8, 240)
  assert.equal(again.target(p), exit)
  again.use(p)
  assert.ok(!inside(p))
  assert.ok(route(db).state.depotClear)
})
test('depot movement cannot drift through walls and locked saves reject invalid weapons', () => {
  const p = new T.Vector3(100, 3, 278)
  constrain(p, p.clone(), true)
  assert.deepEqual(p.toArray(), [9, -4.8, 272])
  const r = route({
    getItem: () =>
      JSON.stringify({
        gear: ['ak', 'bad'],
        weapon: 'ak',
        spawn: p,
        clear: true,
      }),
  })
  assert.deepEqual(r.state.gear, ['sword'])
  assert.ok(!inside(r.state.spawn))
})
test('the rack exposes only the chosen weapon and transfers grip coordinates', () => {
  const socket = new T.Group(),
    blade = new T.Group()
  socket.add(blade)
  const choose = rack(socket)
  for (const w of arsenal) {
    choose(w.id)
    const visible = socket.children.filter((o) => o.visible)
    assert.equal(visible.length, 1)
    assert.equal(visible[0].name, w.id === 'sword' ? '' : w.id)
    if (w.id !== 'sword') assert.ok(gearModel(w.id).children.length >= 4)
  }
})
test('bow reaches farther than rifle and book at the same aim point', () => {
  const cam = new T.PerspectiveCamera()
  cam.position.y = 1.35
  const hero = { p: new T.Vector3() },
    mob = { hp: 3, p: new T.Vector3(0, 0, -28) }
  for (const w of arsenal.slice(1))
    assert.equal(
      aimShot(cam, hero, [mob], [], w.range).target,
      w.id === 'bow' ? mob : null,
    )
})
