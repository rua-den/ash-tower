import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { sequence, supplies } from '../src/combat/loadout.js'
import { articulate, rack } from '../src/actors/gear.js'
import { route } from '../src/world/route.js'
import { slam } from '../src/combat/warden.js'
import { crate } from '../src/world/depot.js'
for (const hz of [30, 60, 120]) {
  test(
    'one release, matched string and arrow, one magazine insertion at ' +
      hz +
      ' Hz',
    () => {
      const stock = supplies({ mag: 7 }),
        seq = sequence(stock)
      const group = new T.Group(),
        select = rack(group)
      for (const action of ['bow', 'book', 'reload']) {
        const id = action === 'reload' ? 'ak' : action
        select(id)
        assert.ok(seq.start(action))
        assert.equal(seq.start('ak'), false)
        const events = []
        let peak = 0
        for (let i = 0; seq.kind && i < hz * 2; i++) {
          const event = seq.step(1 / hz)
          if (event) events.push(event)
          articulate(group, id, seq.pose, stock)
          peak = Math.max(peak, seq.pose.draw, seq.pose.chant, seq.pose.drop)
          if (id === 'bow') {
            const end = group
              .getObjectByName('top')
              .localToWorld(new T.Vector3(0, 0.5, 0))
            assert.ok(
              Math.abs(
                end.z - 0.35 - group.getObjectByName('arrow').position.z,
              ) < 1e-6,
            )
          }
        }
        assert.deepEqual(events, [action === 'reload' ? 'insert' : action])
        assert.equal(peak, 1)
        if (id === 'book') assert.equal(stock.mana, 75)
      }
      assert.equal(stock.arrows, 17)
      assert.equal(stock.mag, 30)
      assert.equal(stock.reserve, 67)
    },
  )
}
test('cancel before release preserves resources, empty stocks block shots and mana recovers', () => {
  const pool = supplies({ arrows: 1, mag: 0, reserve: 3, mana: 0 }),
    q = sequence(pool)
  assert.equal(q.start('book'), false)
  q.start('bow')
  q.step(0.36)
  q.cancel()
  assert.equal(pool.arrows, 1)
  q.start('bow')
  q.step(1)
  assert.equal(q.start('bow'), false)
  q.start('reload')
  q.step(1)
  q.cancel()
  assert.equal(pool.mag, 0)
  q.start('ak')
  assert.equal(q.step(2), 'insert')
  assert.equal(pool.mag, 3)
  assert.equal(pool.reserve, 0)
  for (let i = 0; i < 3; i++) assert.ok(q.start('ak'))
  assert.equal(q.start('ak'), false)
  assert.ok(q.start('book'))
})
test('boss checkpoint and crate refill survive campaign reload', () => {
  let data = {
    clear: true,
    open: true,
    signal: true,
    pierClear: true,
    guardsClear: true,
    stock: { mag: 0, reserve: 0, arrows: 0, mana: 16 },
  }
  const db = {
    getItem: () => JSON.stringify(data),
    setItem: (_, s) => (data = JSON.parse(s)),
  }
  const r = route(db)
  r.use({ ...crate })
  const saved = route(db).state
  assert.equal(saved.guardsClear, true)
  assert.equal(saved.depotClear, false)
  assert.deepEqual(saved.stock, { mag: 0, reserve: 90, arrows: 18, mana: 16 })
})
test('warden telegraphs, enrages and allows dodge, jump or leaving the area', () => {
  const a = {
    wind: 0,
    hp: 48,
    cd: 0,
    warning: new T.Group(),
    root: new T.Group(),
  }
  const hits = []
  function swing(hp, l, dodge, lift) {
    a.hp = hp
    a.cd = 0
    const hit = (p, n) => hits.push(n)
    slam(a, 2, 0.01, {}, 0, hit)
    assert.ok(a.wind > 0)
    slam(a, l, 1, { lift }, dodge, hit)
  }
  swing(48, 2, 0, 0)
  swing(24, 3.5, 0, 0)
  swing(23, 2, 0.2, 0)
  swing(23, 2, 0, 1)
  swing(23, 4, 0, 0)
  assert.deepEqual(hits, [24, 32])
})
test('legacy depot saves unlock the boss without replaying guards', () => {
  const r = route({
    getItem: () =>
      JSON.stringify({
        clear: true,
        open: true,
        signal: true,
        pierClear: true,
        depotClear: true,
      }),
  })
  assert.ok(r.state.guardsClear)
  assert.equal(r.state.depotClear, false)
})
test('cancel reload, restore magazine and start a cast without stale curves', () => {
  const pool = supplies({ mag: 8 }),
    seq = sequence(pool)
  const socket = new T.Group(),
    select = rack(socket)
  select('ak')
  seq.start('reload')
  seq.step(0.6)
  articulate(socket, 'ak', seq.pose, pool)
  assert.equal(socket.getObjectByName('mag').visible, false)
  assert.equal(socket.getObjectByName('spent').visible, true)
  seq.cancel()
  articulate(socket, 'ak', seq.pose, pool)
  assert.equal(socket.getObjectByName('mag').visible, true)
  assert.equal(socket.getObjectByName('spent').visible, false)
  assert.equal(pool.mag, 8)
  seq.start('book')
  seq.step(0.6)
  assert.equal(seq.pose.drop, 0)
  assert.ok(seq.pose.chant > 0.7)
})
