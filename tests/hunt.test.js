import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { advanceZombies } from '../src/combat/zombies.js'
import { impact, settle, limits } from '../src/combat/poise.js'
import { profile, huntKey } from '../src/hunt/profile.js'
import { hunt, arenaState, reward } from '../src/hunt/run.js'
import { route, key } from '../src/world/route.js'
import { encounter } from '../src/world/wilds.js'

function memory() {
  const data = new Map()
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  }
}

// An enemy in reach, hit on a fixed beat for ten seconds. Counts its own hits.
function pressure(weapon, interval) {
  const hero = { p: new T.Vector3(), stun: 0, lift: 0 }
  const mob = {
    p: new T.Vector3(0, 0, 1.3),
    hp: 999,
    z: 1,
    stun: 0,
    cd: 0,
    wind: 0,
    death: 0,
    root: new T.Group(),
    body: new T.Group(),
  }
  let hurt = 0,
    next = 0,
    breaks = 0
  for (let t = 0; t < 10; t += 1 / 60) {
    if (t >= next) {
      next += interval
      if (impact(mob, weapon)) breaks++
    }
    advanceZombies({
      hero,
      zombies: [mob],
      d: 1 / 60,
      awake: true,
      dodge: 0,
      damage: () => hurt++,
      turn() {},
      pose() {},
      bounds() {},
      fx: {},
    })
  }
  return { hurt, breaks }
}

for (const [name, weapon, interval] of [
  ['AK', 'ak', 0.145],
  ['light sword', 'sword', 0.43],
])
  test(name + ' can no longer hold an enemy still', () => {
    const { hurt, breaks } = pressure(weapon, interval)
    assert.ok(breaks >= 2, 'breaks ' + breaks)
    assert.ok(hurt >= 1, 'enemy never attacked')
  })

test('a full bar stuns, cancels the attack and then locks', () => {
  const boss = { boss: true, wind: 0.9, rush: { left: 4 }, cd: 0, stun: 0 }
  let hits = 0
  while (!impact(boss, 'lance')) hits++
  assert.equal(hits + 1, Math.ceil(limits.boss.max / 3))
  assert.deepEqual(
    [boss.wind, boss.rush.left, boss.stun],
    [0, 0, limits.boss.stun],
  )
  assert.equal(impact(boss, 'lance'), false)
  assert.equal(boss.poise, 0)
  for (let i = 0; i < 40; i++) settle(boss, 0.1)
  impact(boss, 'sword')
  assert.equal(boss.poise, 1)
  for (let i = 0; i < 30; i++) settle(boss, 0.1)
  assert.equal(boss.poise, 0)
})

const play = (record) => {
  const r = hunt(record)
  r.begin()
  assert.equal(r.state.phase, 'wave')
  assert.equal(r.cleared()[0][0], 'elder')
  r.cleared()
  assert.equal(r.state.phase, 'choice')
  return r
}

test('banking brings one core home, clearing the enraged wave brings two', () => {
  const store = memory()
  play(profile(store)).bank()
  assert.equal(profile(store).data.cores, 1)
  const r = play(profile(store))
  assert.ok(r.stay().length)
  r.cleared()
  assert.equal(r.state.result, 'bank')
  assert.equal(profile(store).data.cores, 3)
})

for (const way of ['die', 'leave'])
  test(way + ' loses the unbanked core and keeps the XP', () => {
    const store = memory()
    const record = profile(store)
    const r = play(record)
    r.stay()
    r.kill(true)
    r[way]()
    r.cleared()
    r.bank()
    const after = profile(store).data
    assert.equal(after.cores, 0)
    assert.equal(after.runs, 1)
    assert.equal(r.state.earned, reward.boss)
    assert.equal(after.level, 3)
  })

test('points and cores raise health and damage, within limits', () => {
  const store = memory()
  const record = profile(store)
  record.gain(150)
  assert.equal(record.data.points, 4)
  assert.ok(record.spend('cong'))
  assert.ok(record.spend('ben'))
  assert.equal(record.spend('luck'), false)
  record.data.cores = 5
  for (let i = 0; i < 3; i++) assert.ok(record.upgrade('ak'))
  assert.equal(record.upgrade('ak'), false)
  assert.equal(record.maxHp(), 110)
  assert.ok(Math.abs(record.scale('ak') - 1.08 * 1.45) < 1e-9)
  assert.ok(Math.abs(record.scale('bow') - 1.08) < 1e-9)
  assert.ok(record.upgrade('sword'))
  for (const id of ['sword', 'spin', 'beam'])
    assert.ok(Math.abs(record.scale(id) - 1.08 * 1.15) < 1e-9, id)
})

test('a hunt never writes the campaign save and survives a damaged record', () => {
  const store = memory()
  store.setItem(key, 'campaign')
  store.setItem(huntKey, '{broken')
  const record = profile(store)
  play(record).bank()
  assert.equal(store.getItem(key), 'campaign')
  assert.equal(record.data.level, 1)
  const arena = arenaState(1)
  const disposable = memory()
  disposable.setItem(key, JSON.stringify(arena))
  const state = route(disposable).state
  assert.deepEqual(state.spawn, { x: 0, z: 1683 })
  assert.ok(state.gear.includes('ak') && state.gear.includes('chime'))
  assert.equal(state.expedition.day, 2)
})

test('every arena opens on a forest wave with full supplies', () => {
  const seen = new Set()
  for (const runs of [0, 1, 2]) {
    const disposable = memory()
    disposable.setItem(key, JSON.stringify(arenaState(runs)))
    const { expedition, stock } = route(disposable).state
    const wave = encounter(expedition, false)
    assert.ok(wave.length >= 3)
    seen.add(wave[0][0])
    assert.deepEqual(stock, { mag: 30, reserve: 90, arrows: 18, mana: 100 })
  }
  assert.equal(seen.size, 3)
})
