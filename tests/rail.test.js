import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { route, constrain } from '../src/world/route.js'
import { back, platform, relay, onRail } from '../src/world/transit.js'
import { advanceZombies } from '../src/combat/zombies.js'
import { mutant, squad } from '../src/combat/rail.js'
import { gearModel, articulate, rack } from '../src/actors/gear.js'
import { compactGear, pixelRatio } from '../src/render/mobile.js'
const data = {
  clear: true,
  open: true,
  pierClear: true,
  signal: true,
  guardsClear: true,
}
function campaign(initial) {
  let content = JSON.stringify(initial)
  const db = { getItem: () => content, setItem: (_, v) => (content = v) }
  return () => route(db)
}
test('boss drops a single persistent key and supplies, transit and pump survive reload', () => {
  const reload = campaign({
    ...data,
    stock: { arrows: 1, reserve: 11, mana: 4 },
  })
  const r = reload(),
    p = new T.Vector3(0, -4.8, 271)
  assert.equal(r.nearby(p), null)
  r.defeatWarden(p, { x: 1, z: 254 })
  r.defeatWarden(p, { x: 7, z: 267 })
  const game = reload()
  assert.equal(game.target(p).z, 254)
  assert.equal(game.nearby(p), null)
  p.z = 254
  game.use(p)
  assert.equal(game.nearby(p), null)
  const again = reload()
  assert.deepEqual(again.state.stock, {
    mag: 30,
    reserve: 41,
    arrows: 7,
    mana: 100,
  })
  assert.equal(again.target(p), platform)
  p.z = 271
  again.use(p)
  assert.ok(onRail(reload().state.spawn))
  p.z = 514
  assert.equal(again.nearby(p), null)
  again.state.railClear = true
  assert.equal(again.target(p), relay)
  again.use(p)
  assert.equal(reload().target(p), back)
  p.z = 480
  again.use(p)
  assert.equal(p.z, 268)
  assert.ok(reload().state.pumped)
})
test('cleared legacy saves recover the drop and incomplete saves cannot enter station', () => {
  const s = campaign({ ...data, depotClear: true })().state
  assert.equal(s.drop.z, 266)
  const locked = campaign({
    ...data,
    spawn: { x: 0, z: 480 },
    core: true,
    pumped: true,
  })().state
  assert.ok(!locked.core && !locked.pumped && !onRail(locked.spawn))
  const p = new T.Vector3(40, 0, 555)
  constrain(p, p.clone(), true)
  assert.deepEqual(p.toArray(), [6.3, -4.8, 515])
})
for (const hz of [30, 60, 120])
  test(
    'spitter locks location, warns, can miss, and stops on death at ' +
      hz +
      'Hz',
    () => {
      const hero = { p: new T.Vector3(0, -4.8, 483) },
        a = {
          hp: 6,
          root: new T.Group(),
          body: new T.Group(),
          death: 0,
          p: new T.Vector3(0, -4.8, 492),
          mark: new T.Group(),
          stun: 0,
          cd: 0,
          wind: 0,
        }
      let hits = 0
      const step = () =>
        advanceZombies({
          zombies: [a],
          hero,
          d: 1 / hz,
          awake: true,
          dodge: 0,
          turn() {},
          bounds() {},
          pose() {},
          damage() {
            hits++
          },
          fx: {},
        })
      step()
      assert.ok(a.mark.visible)
      hero.p.x = 3
      for (let i = 0; i < hz; i++) step()
      assert.equal(hits, 0)
      for (let i = 0; i < hz * 4; i++) step()
      assert.equal(hits, 1)
      a.hp = 0
      step()
      assert.ok(!a.mark.visible)
    },
  )
function count(o) {
  let n = 0
  o.traverseVisible((c) => {
    if (c.isMesh) n++
  })
  return n
}
test('mobile batching retains animated weapon parts and reduces visible meshes', () => {
  const socket = new T.Group(),
    select = rack(socket, true)
  for (const id of ['bow', 'book', 'ak']) {
    const m = gearModel(id),
      n = count(m)
    compactGear(m)
    console.log(id, n, count(m))
    assert.ok(count(m) < n)
    select(id)
    const p = { phase: 0.32, drop: 0.4, draw: 0.6, chant: 0.8, release: 0 }
    articulate(socket, id, p, { arrows: 2 })
    assert.equal(socket.children.filter((c) => c.visible).length, 1)
  }
  assert.equal(socket.getObjectByName('spent').visible, true)
  assert.equal(socket.getObjectByName('mag').visible, false)
  assert.ok(pixelRatio(390, 844, 3, true) < pixelRatio(390, 844, 3, false))
  assert.ok(pixelRatio(900, 1600, 3, true) ** 2 * 900 * 1600 <= 980001)
})
test('platform geometry and mutant skins build in both renderer paths', async () => {
  globalThis.document = {
    createElementNS: () => ({ addEventListener() {} }),
    createElement: () => ({
      getContext: () =>
        new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
    }),
  }
  const { station } = await import('../src/world/station.js')
  const { actor } = await import('../src/actors/rig.js')
  const { skinMob } = await import('../src/render/batch.js')
  for (const gpu of [false, true]) {
    const s = new T.Scene(),
      map = station(s, gpu, {})
    console.log('hall', gpu, count(map.hall))
    assert.equal(map.walls.length, 4)
    const { cameraLimit } = await import('../src/render/camera.js')
    const { warehouse } = await import('../src/world/warehouse.js')
    for (const [area, z] of [
      [map, 479.6],
      [warehouse(s, gpu, {}), 240],
    ]) {
      const a = new T.Vector3(0, -3.3, z)
      const limit = cameraLimit(
        a,
        a.clone().add(new T.Vector3(0, 0, -4)),
        area.walls,
      )
      assert.ok(limit > 0.2 && limit < 1.3)
    }
    assert.ok(count(map.hall) < (gpu ? 65 : 600))
    for (const [kind, x, z] of squad) {
      const a = mutant(actor(map.root, 1, x, z), kind, map.root)
      if (gpu) skinMob(a)
      assert.ok(a.hp >= 4)
    }
    map.update(1)
  }
})
