import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { route, constrain } from '../src/world/route.js'
import { platform, relay, onRail } from '../src/world/transit.js'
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
  again.state.waveClear = true
  assert.equal(again.nearby(p), null)
  again.defeatConductor(p, { x: 0, z: 506 })
  p.z = 506
  again.use(p)
  p.z = 514
  assert.equal(again.target(p), relay)
  again.use(p)
  assert.equal(reload().target(p).name, 'Hầm tàu điện')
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
function mockCanvas() {
  globalThis.document = {
    createElementNS: () => ({ addEventListener() {} }),
    createElement: () => ({
      getContext: () =>
        new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
    }),
  }
}
test('platform geometry and mutant skins build in both renderer paths', async () => {
  mockCanvas()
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
    assert.ok(count(map.hall) < (gpu ? 10 : 600))
    for (const [kind, x, z] of squad) {
      const a = mutant(actor(map.root, 1, x, z), kind, map.root)
      if (gpu) skinMob(a)
      assert.ok(a.hp >= 4)
    }
    map.update(1)
  }
})
import { chain, conductor, strike } from '../src/combat/conductor.js'
import { hatch, breaker, trainDoor, underground } from '../src/world/transit.js'
import { sequence, supplies } from '../src/combat/loadout.js'
import { activePose } from '../src/actors/weapon-motion.js'
const atStation = { ...data, depotClear: true, core: true, waveClear: true }
test('station boss loot persists once, pump gates descent, electricity gates completion', () => {
  const reload = campaign(atStation)
  const r = reload(),
    p = new T.Vector3(0, -4.8, 498)
  assert.equal(r.nearby(relay), null)
  assert.equal(r.nearby(hatch), null)
  r.defeatConductor(p, p)
  r.defeatConductor(p, hatch)
  const s = reload()
  assert.equal(s.state.arcDrop.z, 498)
  assert.equal(s.nearby(hatch), null)
  s.use(p)
  assert.equal(reload().state.weapon, 'arc')
  assert.equal(reload().nearby(p), null)
  assert.equal(reload().state.gear.filter((x) => x === 'arc').length, 1)
  p.z = 514
  s.use(p)
  assert.equal(s.target(p), hatch)
  p.x = -4
  s.use(p)
  assert.equal(p.z, 723)
  const t = reload()
  assert.ok(underground(t.state.spawn))
  assert.equal(t.nearby(breaker), null)
  t.state.tunnelWave = true
  t.defeatBull(p, p)
  t.use(p)
  p.z = 755
  t.use(p)
  assert.equal(reload().target(p), trainDoor)
  p.z = 720
  t.use(p)
  assert.equal(p.z, 511)
  assert.ok(reload().state.power)
})
test('legacy pump unlocks weapon, unfinished older wave starts boss and blocks tunnel', () => {
  const old = {
    ...atStation,
    waveClear: undefined,
    railClear: true,
    spawn: { x: 0, z: 723 },
  }
  const s = campaign({ ...old, pumped: true })().state
  assert.equal(s.arcDrop.z, 510)
  assert.ok(s.pumped)
  const u = campaign({ ...old, gear: ['arc'], weapon: 'arc', power: true })()
    .state
  assert.ok(u.waveClear && !u.railClear && !u.power && !underground(u.spawn))
  assert.equal(u.weapon, 'sword')
})
for (const hz of [30, 60, 120])
  test(
    'boss telegraph, dodging, jumping and rage damage at ' + hz + ' Hz',
    () => {
      for (const hp of [64, 32])
        for (const mode of ['hit', 'jump', 'dodge', 'move']) {
          const a = { wind: 0, cd: 0, hp, warning: new T.Group() },
            hero = { p: new T.Vector3(0, -4.8, 490) }
          let loss = 0,
            warns = 0
          const tick = () =>
            strike(
              a,
              7,
              1 / hz,
              hero,
              mode === 'dodge' ? 0.2 : 0,
              (_, n) => (loss += n),
              null,
              { burst() {} },
              () => warns++,
            )
          tick()
          if (mode === 'move') hero.p.x = 3
          if (mode === 'jump') hero.lift = 1
          for (let i = 0; i < hz * 1.2; i++) tick()
          assert.equal(warns, 1)
          assert.equal(loss, mode === 'hit' ? (hp === 64 ? 22 : 28) : 0)
        }
    },
  )
test('arc ammo, pose and chain bounds', () => {
  const pool = supplies({ mana: 12 }),
    seq = sequence(pool)
  assert.ok(seq.start('arc'))
  assert.equal(pool.mana, 0)
  assert.equal(seq.start('arc'), false)
  assert.ok(activePose({ weapon: 'arc' }))
  const mobs = [0, 10, 3, 4, 5, 6].map((x) => ({
    p: new T.Vector3(x, 0, 0),
    hp: 4,
  }))
  mobs[2].hp = 0
  chain(mobs[0], mobs, (m, n) => (m.hp -= n), null, { burst() {} })
  assert.deepEqual(
    mobs.map((m) => m.hp),
    [4, 4, 0, 2, 2, 4],
  )
})
test('tunnel instances, boundaries, breaker lights and boss skin', async () => {
  mockCanvas()
  const { tunnel } = await import('../src/world/tunnel.js')
  const { actor } = await import('../src/actors/rig.js')
  const { skinMob } = await import('../src/render/batch.js')
  const state = {},
    scene = new T.Scene(),
    t = tunnel(scene, true, state)
  t.update()
  const lights = t.root.getObjectByName('railLights'),
    door = t.root.getObjectByName('trainShutter')
  assert.ok(!lights.visible && door.visible)
  state.power = true
  t.update()
  assert.ok(lights.visible && !door.visible)
  console.log('tunnel', count(tunnel(scene, false, state).hall), count(t.hall))
  assert.ok(count(t.hall) <= 10)
  assert.ok(t.walls.some((b) => b.containsPoint(new T.Vector3(0, -3, 718.5))))
  const boss = conductor(actor(t.root, 4, 0, 509), t.root)
  skinMob(boss)
  assert.equal(boss.hp, 64)
  const p = new T.Vector3(9, 0, 780)
  constrain(p, p, true)
  assert.deepEqual(p.toArray(), [3.8, -4.8, 756])
})
import { rammer, charge, pierce, ramHP } from '../src/combat/ram.js'
import { aboard, returnDoor, cab } from '../src/world/transit.js'
const atTunnel = {
  ...atStation,
  railClear: true,
  pumped: true,
  tunnelWave: true,
  gear: ['arc'],
}
test('bull guards breaker, persistent loot, powered boarding, cab and return', () => {
  const reload = campaign(atTunnel)
  let r = reload()
  const p = new T.Vector3(0, -4.8, 739)
  assert.equal(r.nearby(breaker), null)
  assert.equal(r.nearby(trainDoor), null)
  r.defeatBull(p, p)
  r.defeatBull(p, breaker)
  r = reload()
  assert.equal(r.target(p).z, 739)
  r.use(p)
  assert.equal(r.nearby(p), null)
  assert.equal(reload().state.weapon, 'lance')
  assert.equal(r.nearby(trainDoor), null)
  p.z = 755
  r.use(p)
  assert.equal(reload().target(p), trainDoor)
  p.x = 3
  r.use(p)
  assert.ok(aboard(reload().state.spawn))
  assert.equal(r.nearby(cab), null)
  r.state.trainWave = true
  r.defeatInspector(p, p)
  r.use(p)
  p.z = 992
  r.use(p)
  assert.equal(reload().target(p).name, 'Ga Chân Tháp')
  assert.ok(reload().state.departed)
  p.z = 960
  r.use(p)
  assert.equal(p.z, 752)
  assert.equal(reload().state.gear.filter((id) => id === 'lance').length, 1)
})
test('old powered saves receive a drop, unpowered saves cannot skip boss', () => {
  const old = {
    ...atTunnel,
    tunnelWave: undefined,
    tunnelClear: true,
    spawn: { x: 0, z: 965 },
  }
  const powered = campaign({ ...old, power: true })().state
  assert.equal(powered.lanceDrop.z, 751)
  assert.ok(powered.power)
  const locked = campaign({
    ...old,
    gear: ['lance'],
    weapon: 'lance',
    departed: true,
  })().state
  assert.ok(
    locked.tunnelWave &&
      !locked.tunnelClear &&
      !locked.power &&
      !locked.departed,
  )
  assert.equal(locked.spawn.z, 723)
  assert.equal(locked.weapon, 'sword')
})
test('train geometry and both ramming rigs build with and without batching', async () => {
  mockCanvas()
  const { train } = await import('../src/world/train.js')
  const { actor } = await import('../src/actors/rig.js')
  const { skinMob } = await import('../src/render/batch.js')
  for (const gpu of [false, true]) {
    const state = {},
      area = train(new T.Scene(), gpu, state)
    area.update(1)
    console.log('coach', gpu, count(area.hall))
    if (gpu) assert.ok(count(area.hall) < 15)
    for (const boss of [true, false]) {
      const mob = rammer(actor(area.root, 4, 0, 975), area.root, boss)
      if (gpu) skinMob(mob)
      assert.equal(mob.hp, boss ? ramHP : 8)
      assert.ok(!mob.warning.visible)
    }
    const p = new T.Vector3(8, 3, 1000)
    constrain(p, p, true)
    assert.deepEqual(p.toArray(), [1.85, -4.8, 993])
  }
})
for (const hz of [30, 60, 120])
  test(
    'locked charge at ' +
      hz +
      ' Hz hits only once and allows sidestep, dodge and jump',
    () => {
      for (const hp of [80, 40, 8])
        for (const mode of ['hit', 'move', 'jump', 'dodge']) {
          const a = {
            p: new T.Vector3(0, -4.8, 731),
            hp,
            boss: hp !== 8,
            wind: 0,
            cd: 0,
            rush: { dir: new T.Vector3(), left: 0, width: 1 },
            warning: new T.Group(),
          }
          const hero = { p: new T.Vector3(0, -4.8, 723) }
          let hits = 0,
            warning = 0
          const step = () =>
            charge(
              a,
              hero.p.clone().sub(a.p).normalize(),
              hero.p.distanceTo(a.p),
              1 / hz,
              hero,
              mode === 'dodge' ? 0.25 : 0,
              (_, v) => (hits += v),
              null,
              () => warning++,
            )
          step()
          assert.equal(warning, 1)
          if (mode === 'move') hero.p.x = 2
          if (mode === 'jump') hero.lift = 1
          for (let i = 0; i < 2 * hz; i++) step()
          if (mode === 'hit') assert.ok(a.p.distanceTo(hero.p) >= a.rush.width)
          assert.equal(
            hits,
            mode === 'hit' ? (hp === 80 ? 25 : hp === 40 ? 32 : 15) : 0,
          )
        }
    },
  )
test('Xuyen Tam hits aligned targets, stops at walls, debits 18 mana once', () => {
  const stock = supplies({ mana: 18 }),
    seq = sequence(stock)
  assert.ok(seq.start('lance'))
  assert.ok(!seq.start('lance'))
  assert.equal(stock.mana, 0)
  const group = new T.Group(),
    select = rack(group, true)
  for (const id of ['lance', 'arc', 'ak', 'book', 'bow', 'lance']) {
    select(id)
    assert.equal(group.children.length, 1)
    assert.equal(group.children[0].name, id)
    assert.ok(activePose({ weapon: id }))
  }
  const mobs = [4, 6, 8, 10, 14].map((z) => ({
    hp: 8,
    p: new T.Vector3(0, 0, z),
  }))
  mobs[2].p.x = 2
  const shot = {
    target: mobs[0],
    origin: new T.Vector3(0, 1, 0),
    end: new T.Vector3(0, 1, 4),
  }
  const walls = [new T.Box3(new T.Vector3(-2, 0, 12), new T.Vector3(2, 3, 13))]
  assert.deepEqual(pierce(shot, mobs, walls), [mobs[1], mobs[3]])
  assert.equal(shot.end.z, 12)
})
import {
  platformExit,
  arrive,
  portal,
  seal,
  lobbyExit,
  atGate,
  inTower,
} from '../src/world/threshold.js'
import { bellKeeper, toll, spread, flare } from '../src/combat/bell.js'
const trainSave = {
  ...atTunnel,
  tunnelClear: true,
  power: true,
  gear: ['lance', 'arc'],
  trainWave: true,
}
test('inspector gates travel, single drop, two-way tower and floor save', () => {
  const load = campaign(trainSave)
  const r = load(),
    p = new T.Vector3(0, -4.8, 982)
  assert.equal(r.nearby(cab), null)
  r.defeatInspector(p, p)
  r.defeatInspector(p, cab)
  const g = load()
  assert.equal(g.target(p).z, 982)
  g.use(p)
  assert.equal(g.nearby(p), null)
  assert.equal(load().state.weapon, 'flare')
  p.z = 992
  g.use(p)
  assert.equal(load().nearby(p), arrive)
  g.use(p)
  assert.ok(atGate(load().state.spawn))
  assert.equal(g.nearby(portal), null)
  p.z = 1200
  g.use(p)
  assert.equal(p.z, 989)
  p.z = 992
  g.use(p)
  g.state.gateClear = true
  p.z = 1235
  g.use(p)
  assert.ok(inTower(load().state.spawn))
  assert.equal(g.nearby(seal), null)
  g.state.floorClear = true
  p.z = 1463
  g.use(p)
  assert.equal(load().target(p).action, 'Lên tầng 2')
  g.use(p)
  assert.equal(load().state.spawn.z, 1683)
  p.z = 1703
  assert.equal(g.nearby(p), null)
  g.state.jadeClear = true
  g.use(p)
  assert.ok(load().state.prism)
  p.z = 1680
  g.use(p)
  assert.equal(p.z, 1460)
  assert.equal(load().target(p), lobbyExit)
  p.z = 1440
  g.use(p)
  assert.equal(g.target(p), platformExit)
  p.z = 1200
  g.use(p)
  assert.equal(g.target(p), returnDoor)
  assert.equal(load().state.gear.filter((id) => id === 'flare').length, 1)
})
test('legacy departure recovers gun, unfinished train wave and invalid floors stay gated', () => {
  const old = {
    ...trainSave,
    trainWave: undefined,
    trainClear: true,
    spawn: { x: 0, z: 1443 },
  }
  const done = campaign({ ...old, departed: true })().state
  assert.equal(done.flareDrop.z, 988)
  assert.equal(done.spawn.z, 1203)
  const blocked = campaign({
    ...old,
    gear: ['flare'],
    weapon: 'flare',
    lit: true,
  })().state
  assert.ok(blocked.trainWave && !blocked.trainClear && !blocked.lit)
  assert.equal(blocked.spawn.z, 963)
  assert.equal(blocked.weapon, 'sword')
})
for (const hz of [30, 60, 120])
  test(
    'bell ring crosses once with jump and dodge windows at ' + hz + ' Hz',
    () => {
      for (const hp of [88, 44, 9])
        for (const mode of ['hit', 'jump', 'dodge']) {
          const a = {
            p: new T.Vector3(),
            boss: hp !== 9,
            hp,
            wind: 0,
            cd: 0,
            warning: new T.Group(),
            wave: { radius: 0 },
          }
          const hero = { p: new T.Vector3(0, 0, 8) }
          let loss = 0,
            cues = 0,
            avoid = 0
          for (let i = 0; i < 2.6 * hz; i++) {
            hero.lift = mode === 'jump' && avoid > 0 ? 0.84 : 0
            toll(
              a,
              8,
              1 / hz,
              hero,
              mode === 'dodge' && avoid > 0 ? 0.2 : 0,
              (_, n) => (loss += n),
              (near) => {
                if (near) {
                  cues++
                  avoid = 0.42
                }
              },
            )
            avoid -= 1 / hz
          }
          assert.equal(cues, 1)
          assert.equal(
            loss,
            mode === 'hit' ? (hp === 88 ? 23 : hp === 44 ? 30 : 14) : 0,
          )
        }
    },
  )
test('flare cone excludes center hit, distant, dead and occluded mobs', () => {
  const s = supplies({ mana: 16 }),
    seq = sequence(s)
  assert.ok(seq.start('flare'))
  assert.equal(s.mana, 0)
  assert.equal(seq.start('flare'), false)
  const group = new T.Group()
  rack(group, true)('flare')
  assert.equal(group.children[0].name, 'flare')
  assert.ok(activePose({ weapon: 'flare' }))
  const mobs = [
    [0, 5],
    [1, 7],
    [0, 19],
    [5, 6],
    [0, 13],
    [-1, 6],
  ].map(([x, z]) => ({ p: new T.Vector3(x, 0, z), hp: 10 }))
  mobs[5].hp = 0
  const wall = new T.Box3(new T.Vector3(-4, 0, 10), new T.Vector3(4, 4, 11))
  assert.deepEqual(
    spread(
      {
        origin: new T.Vector3(0, 1, 0),
        end: new T.Vector3(0, 1, 5),
        target: mobs[0],
      },
      mobs,
      [wall],
    ),
    [mobs[1]],
  )
  assert.ok(flare.splash < flare.damage)
})
test('gate and lobby batch correctly; compact skins reduce triangle count with same joints', async () => {
  mockCanvas()
  const { tower, plaza } = await import('../src/world/tower.js')
  const { actor } = await import('../src/actors/rig.js')
  const { skinMob } = await import('../src/render/batch.js')
  const { rammer } = await import('../src/combat/ram.js')
  for (const inner of [false, true]) {
    const counts = [false, true].map((gpu) => {
      const s = tower(new T.Scene(), gpu, { gateClear: true, lit: true }, inner)
      s.update(1)
      assert.equal(s.walls.length, 4)
      return count(s.hall)
    })
    console.log('tower static', inner, counts)
    assert.ok(counts[1] < 14)
  }
  const values = [false, true].map((compact) => {
    const root = new T.Group()
    let triangles = 0
    plaza.forEach(([kind, x, z], i) => {
      const m = actor(root, (i % 4) + 1, x, z)
      if (kind === 'bell') bellKeeper(m, root)
      else if (kind === 'charger') rammer(m, root)
      else mutant(m, kind, root)
      skinMob(m, compact)
      m.root.traverse((o) => {
        if (o.isMesh)
          triangles +=
            (o.geometry.index?.count ?? o.geometry.attributes.position.count) /
            3
      })
    })
    const boss = bellKeeper(actor(root, 4, 0, 988), root, true)
    skinMob(boss, compact)
    assert.equal(boss.hp, 88)
    return triangles
  })
  console.log('plaza triangles', values)
  assert.ok(values[1] < values[0])
})

test('tower saves retain boss checkpoint and gate the upper hall', () => {
  const cleared = { ...trainSave, trainClear: true, departed: true, gateClear: true }
  const locked = campaign({ ...cleared, guardWave: true, spawn: {x:0,z:1683}, jadeClear:true })()
  assert.ok(locked.state.guardWave && !locked.state.floorClear && !locked.state.jadeClear)
  assert.equal(locked.state.spawn.z,1443)
  const old = campaign({ ...cleared, floorClear:true, lit:true })()
  assert.ok(old.state.guardWave && old.state.gear.includes('flare'))
  assert.equal(old.state.flareDrop,null)
})
test('enraged abbot sends exactly two pulses', async () => {
  const { crown, abbotHP } = await import('../src/combat/bell.js')
  const { actor } = await import('../src/actors/rig.js')
  const root = new T.Group()
  const a = crown(bellKeeper(actor(root,4,0,1460),root,true))
  assert.equal(a.hp,abbotHP)
  a.hp = 54
  a.cd = a.wind = 0
  const hero = {p:a.p.clone()}
  hero.p.z -= 5
  let hits = 0
  for (let i=0;i<160;i++) toll(a,5,1/30,hero,false,()=>hits++)
  assert.equal(hits,2)
  assert.equal(a.wave.radius,0)
})

import { jadeBeast, jadeHP, starPower } from '../src/combat/jade.js'
import { climb, down, astrolabe } from '../src/world/threshold.js'
const jadeSave = { ...trainSave, trainClear:true, departed:true, gateClear:true,
  floorClear:true, lit:true, spawn:{x:0,z:1683} }
test('boss checkpoint, single shard drop, pickup, pillar, ascent and return persist', () => {
  const load = campaign(jadeSave)
  const p = new T.Vector3(0,-4.8,1703)
  const g = load()
  g.defeatJade(p,p)
  assert.equal(g.state.shardDrop,null)
  assert.equal(g.nearby(p),null)
  g.state.jadeWave=true
  g.save(p)
  const boss = load()
  assert.ok(boss.state.jadeWave && !boss.state.jadeClear)
  boss.defeatJade(p,{x:10,z:1800})
  boss.defeatJade(p,{x:0,z:1690})
  const loot = load()
  assert.equal(loot.state.shardDrop.z,1699)
  assert.equal(loot.state.shardDrop.x,5)
  loot.use(loot.state.shardDrop)
  assert.equal(load().state.weapon,'shard')
  assert.equal(load().state.gear.filter(id=>id==='shard').length,1)
  assert.equal(load().state.shardDrop,null)
  loot.use(p)
  assert.equal(load().target(p),climb)
  loot.use(p)
  assert.equal(load().state.spawn.z,1923)
  p.z=1943
  assert.equal(loot.nearby(p),null)
  loot.state.starClear=true
  assert.equal(loot.nearby(p),astrolabe)
  loot.use(p)
  assert.ok(load().state.aligned)
  p.z=1920
  assert.equal(loot.nearby(p),down)
  loot.use(p)
  assert.equal(load().state.spawn.z,1700)
})
test('legacy lit pillar restores loot, unlit hall requires guardian and blocks invalid spawns', () => {
  const old = campaign({...jadeSave,jadeClear:true,prism:true})()
  assert.ok(old.state.shardDrop && old.state.prism)
  const p = new T.Vector3(0,-4.8,1703)
  old.use(p)
  assert.equal(p.z,1923)
  const blocked = campaign({...jadeSave,jadeClear:true,spawn:{x:0,z:1923},gear:['shard'],starClear:true,aligned:true})()
  assert.ok(blocked.state.jadeWave && !blocked.state.jadeClear)
  assert.ok(!blocked.state.aligned && !blocked.state.gear.includes('shard'))
  assert.equal(blocked.state.spawn.z,1683)
})
test('star gun debits on release, resets on misses or target switches and has both poses', () => {
  const pool = supplies({mana:18}), seq = sequence(pool)
  assert.ok(seq.start('shard') && seq.start('shard') && !seq.start('shard'))
  assert.equal(pool.mana,0)
  const a={}, b={}, m={}
  assert.deepEqual([a,a,a,a,null,a,b,b,b].map(t=>starPower(m,t)),[5,5,14,5,5,5,5,5,14])
  assert.ok(activePose({weapon:'shard'}))
  for (const gpu of [true,false]) {
    const socket = new T.Group()
    const equip = rack(socket,gpu)
    equip('shard')
    assert.ok(socket.getObjectByName('shard').children.length)
    equip('sword')
    assert.equal(socket.getObjectByName('shard'),undefined)
  }
})
for (const hz of [30,60,120]) test('guardian re-aims second dash only at half health at '+hz+' Hz', async()=>{
  const {actor} = await import('../src/actors/rig.js')
  for (const hp of [jadeHP,66]) {
    const root=new T.Group(), a=jadeBeast(actor(root,4,0,1700),root,true)
    const hero={p:a.p.clone()}
    hero.p.z-=8
    a.hp=hp
    a.wind=a.cd=0
    let hits=0, cues=0
    for (let i=0;i<hz*2.4;i++) {
      a.cd-=1/hz
      const v=hero.p.clone().sub(a.p)
      charge(a,v.clone().normalize(),v.length(),1/hz,hero,0,()=>hits++,null,()=>cues++)
    }
    assert.equal(cues,hp===66?2:1)
    assert.equal(hits,cues)
  }
})
test('mobile rush stripes share one draw and sky deck renders in both modes', async()=>{
  const {actor}=await import('../src/actors/rig.js')
  const {skinMob}=await import('../src/render/batch.js')
  const {tower,starGuard}=await import('../src/world/tower.js')
  assert.equal(starGuard.length,6)
  for (const gpu of [true,false]) {
    const scene=new T.Scene()
    const state={shardDrop:{x:2,z:1699}}
    for(const sky of [true,false]){
      const t=tower(scene,gpu,state,true,true,sky)
      t.update(1)
      assert.equal(t.walls.length,4)
      assert.equal(t.hall.position.z,sky?1920:1680)
    }
    const a=jadeBeast(actor(scene,4,0,1932),scene)
    assert.equal(a.warning.children.length,10)
    if(gpu){
      skinMob(a,true)
      assert.equal(a.warning.children.length,1)
      assert.equal(a.warning.children[0].count,10)
    }
  }
  assert.ok(pixelRatio(900,1600,3,true)**2*900*1600<=820001)
})

import { oracle, eclipse, detonate, oracleHP } from '../src/combat/eclipse.js'
import { rise, forge } from '../src/world/threshold.js'

const deckSave = {...jadeSave, jadeWave:true, jadeClear:true, prism:true, gear:['shard'], spawn:{x:0,z:1923}}
test('oracle checkpoint, loot, forge gate and return survive reload', () => {
  const load = campaign(deckSave)
  const p = new T.Vector3(0,-4.8,1943)
  const g = load()
  g.defeatOracle(p,p)
  assert.equal(g.state.novaDrop,null)
  assert.equal(g.nearby(p),null)
  g.state.starWave=true
  g.save(p)
  const fight=load()
  assert.ok(fight.state.starWave && !fight.state.starClear)
  fight.defeatOracle(p,{x:20,z:1944})
  fight.defeatOracle(p,{x:0,z:1930})
  const win=load()
  assert.equal(win.state.novaDrop.z,1939)
  assert.equal(win.state.novaDrop.x,5)
  win.use({...win.state.novaDrop})
  assert.equal(load().state.weapon,'nova')
  assert.equal(load().state.novaDrop,null)
  win.use(p)
  assert.equal(load().target(p),rise)
  win.use(p)
  assert.equal(load().state.spawn.z,2163)
  p.z=2183
  assert.equal(win.nearby(p),null)
  win.state.forgeClear=true
  assert.equal(win.nearby(p),forge)
  win.use(p)
  assert.ok(load().state.fire)
  p.z=2160
  win.use(p)
  assert.equal(load().state.spawn.z,1940)
})
test('old completed deck unlocks forge, unfinished deck cannot skip oracle',()=>{
  const old=campaign({...deckSave,starClear:true,aligned:true})()
  assert.ok(old.state.novaDrop && old.state.aligned)
  const p=new T.Vector3(0,-4.8,1943)
  old.use(p)
  assert.equal(p.z,2163)
  const blocked=campaign({...deckSave,starClear:true,gear:['nova'],spawn:{x:0,z:2163},forgeClear:true,fire:true})()
  assert.ok(blocked.state.starWave && !blocked.state.starClear && !blocked.state.fire)
  assert.equal(blocked.state.spawn.z,1923)
  assert.ok(!blocked.state.gear.includes('nova'))
})
test('nova blast respects radius, excludes primary and dead, debits 20 mana',()=>{
  const pool=supplies({mana:20}), seq=sequence(pool)
  assert.ok(seq.start('nova') && !seq.start('nova'))
  assert.equal(pool.mana,0)
  const mobs=[0,3.5,3.51,1].map((x,i)=>({p:new T.Vector3(x,0,0),hp:i===3?0:10}))
  detonate(mobs[0],mobs,{},(a,n)=>a.hp-=n,{burst(){}})
  assert.deepEqual(mobs.map(m=>m.hp),[10,3,10,0])
  assert.ok(activePose({weapon:'nova'}))
})
for (const hz of [30,60,120]) test('oracle locks red disk and orange safe center at '+hz+' Hz',async()=>{
  const {actor}=await import('../src/actors/rig.js')
  const root=new T.Group(), a=oracle(actor(root,4,0,1940),root)
  assert.equal(a.hp,oracleHP)
  const hero={p:new T.Vector3(0,-4.8,1930)}
  function cast(offset,dodge=0){
    let hits=0
    a.wind=a.cd=0
    hero.p.x=0
    const tick=()=>eclipse(a,10,1/hz,hero,dodge,()=>hits++,null,{burst(){}})
    tick()
    hero.p.x=offset
    for(let i=0;i<1.3*hz;i++) tick()
    return hits
  }
  assert.equal(cast(0),1)
  assert.equal(cast(3),0)
  a.hp=76
  assert.equal(cast(0),0)
  assert.ok(a.halo.visible)
  assert.equal(cast(0),1)
  assert.equal(cast(3),1)
  assert.equal(cast(0,0.3),0)
})
test('forge, oracle, acolytes and gun render with and without batching',async()=>{
  const {actor}=await import('../src/actors/rig.js')
  const {skinMob}=await import('../src/render/batch.js')
  const {tower,forgeGuard}=await import('../src/world/tower.js')
  assert.equal(forgeGuard.length,6)
  for(const gpu of [true,false]){
    const scene=new T.Scene()
    for(const furnace of [false,true]){
      const hall=tower(scene,gpu,{novaDrop:{x:1,z:1937},fire:true},true,true,true,furnace)
      hall.update(1)
      assert.equal(hall.hall.position.z,furnace?2160:1920)
      assert.equal(hall.walls.length,4)
      const a=oracle(actor(scene,4,0,1937),scene,!furnace)
      if(gpu) skinMob(a,true)
      assert.ok(a.warning.children.includes(a.halo))
    }
    const socket=new T.Group()
    rack(socket,gpu)('nova')
    assert.ok(socket.getObjectByName('nova').children.length)
  }
})

import { smith, hammer, siphon, smithHP } from '../src/combat/smith.js'
import { liftGate, crystal, towerBounds } from '../src/world/threshold.js'

const forgeSave = {...deckSave, starWave:true, starClear:true, aligned:true, gear:['nova'], spawn:{x:0,z:2163}}
test('forge checkpoint, unique ember loot, fire, crystal and return survive reload', () => {
  const load = campaign(forgeSave)
  const p = new T.Vector3(0,-4.8,2183)
  const g = load()
  g.defeatSmith(p,p)
  assert.equal(g.state.emberDrop,null)
  assert.equal(g.nearby(p),null)
  g.state.forgeWave=true
  g.save(p)
  const fight=load()
  assert.ok(fight.state.forgeWave && !fight.state.forgeClear)
  fight.defeatSmith(p,{x:20,z:2184})
  fight.defeatSmith(p,{x:0,z:2170})
  const win=load()
  assert.equal(win.state.emberDrop.z,2179)
  assert.equal(win.state.emberDrop.x,5)
  win.use({...win.state.emberDrop})
  assert.equal(load().state.weapon,'ember')
  assert.equal(load().state.emberDrop,null)
  assert.equal(load().state.gear.filter(id=>id==='ember').length,1)
  win.use(p)
  assert.equal(load().target(p),liftGate)
  win.use(p)
  assert.equal(load().state.spawn.z,2403)
  p.z=2490
  towerBounds(p)
  assert.equal(p.z,2424)
  assert.equal(win.nearby(p),null)
  win.state.iceClear=true
  assert.equal(win.nearby(p),crystal)
  win.use(p)
  assert.ok(load().state.thawed)
  p.z=2400
  win.use(p)
  assert.equal(load().state.spawn.z,2180)
})
test('legacy fire preserves ascent, forged spawn and weapon stay gated',()=>{
  const old=campaign({...forgeSave,forgeClear:true,fire:true})()
  assert.ok(old.state.emberDrop && old.state.fire)
  const p=new T.Vector3(0,-4.8,2183)
  old.use(p)
  assert.equal(p.z,2403)
  const blocked=campaign({...forgeSave,forgeClear:true,gear:['ember'],spawn:{x:0,z:2403},iceClear:true,thawed:true})()
  assert.ok(blocked.state.forgeWave && !blocked.state.forgeClear && !blocked.state.thawed)
  assert.equal(blocked.state.spawn.z,2163)
  assert.ok(!blocked.state.gear.includes('ember'))
})
test('ember heals only on live hits and respects HP and mana limits',()=>{
  const pool=supplies({mana:15}), seq=sequence(pool)
  assert.ok(seq.start('ember') && !seq.start('ember'))
  assert.equal(pool.mana,0)
  const hero={hp:93}
  for(const [hp,want] of [[0,93],[1,94],[30,98],[10,100]]) {
    siphon(hero,{hp})
    assert.equal(hero.hp,want)
  }
  hero.hp=0
  siphon(hero,{hp:30})
  assert.equal(hero.hp,0)
  assert.ok(activePose({weapon:'ember'}))
})
for (const hz of [30,60,120]) test('hammer locks lanes then both axes at '+hz+' Hz',async()=>{
  const {actor}=await import('../src/actors/rig.js')
  const scene=new T.Scene(), a=smith(actor(scene,4,0,2180),scene)
  assert.equal(a.hp,smithHP)
  const hero={p:new T.Vector3()}
  function cast(x,z,dodge=0){
    let hits=0
    a.wind=a.cd=0
    hero.p.set(1,-4.8,2167)
    const tick=()=>hammer(a,13,1/hz,hero,dodge,()=>hits++,null,{burst(){}})
    tick()
    hero.p.x+=x
    hero.p.z+=z
    for(let i=0;i<1.4*hz;i++) tick()
    return hits
  }
  assert.equal(cast(2,0),0)
  assert.equal(cast(2,0),1)
  a.hp=smithHP/2
  assert.equal(cast(2,0),1)
  assert.equal(cast(0,2),1)
  assert.equal(cast(2,2),0)
  assert.equal(cast(0,0,0.3),0)
  assert.equal(cast(0,0),1)
})
test('bridge, apprentice, smith and ember render in both modes',async()=>{
  const {actor}=await import('../src/actors/rig.js')
  const {skinMob}=await import('../src/render/batch.js')
  const {tower,iceGuard}=await import('../src/world/tower.js')
  assert.equal(iceGuard.length,6)
  for(const gpu of [true,false]){
    const scene=new T.Scene()
    for(const ice of [false,true]){
      const hall=tower(scene,gpu,{emberDrop:{x:1,z:2177},fire:true,thawed:true},true,true,true,true,ice)
      hall.update(1)
      assert.equal(hall.hall.position.z,ice?2400:2160)
      assert.equal(hall.walls.length,4)
      const a=smith(actor(scene,4,0,ice?2415:2177),scene,!ice)
      if(gpu) skinMob(a,true)
      assert.equal(a.warning.children.length,2)
    }
    const socket=new T.Group()
    rack(socket,gpu)('ember')
    assert.ok(socket.getObjectByName('ember').children.length)
  }
})
