import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { route, constrain, key } from '../src/world/route.js'
import { seal, lobbyExit } from '../src/world/threshold.js'
import {
  trialState,
  region,
  habitat,
  resolveEncounter,
  respawnZ,
  practiceHit,
  isSurge,
  stair,
  camp,
  core,
  kiln,
  rest,
  bridge,
  shortcut,
  backwoods,
  keystone,
  relic,
} from '../src/world/expedition.js'
import { encounter, forestAlert } from '../src/world/wilds.js'
import { gearModel, articulate } from '../src/actors/gear.js'
import { activePose } from '../src/actors/weapon-motion.js'
import { sequence, supplies } from '../src/combat/loadout.js'
const vec = (o) => new T.Vector3(o.x, -4.8, o.z)
function fixture(data) {
  let raw = JSON.stringify(data)
  const storage = {
    getItem: (k) => (k === key ? raw : null),
    setItem(k, v) {
      assert.equal(k, key)
      raw = v
    },
  }
  return { load: () => route(storage), raw: () => JSON.parse(raw) }
}
test('old lit save does not skip floor boss; pickup is real, repeat-proof and restored', () => {
  const f = fixture(trialState('boss-chuong')),
    r = f.load()
  assert.equal(r.nearby(stair), null)
  assert.equal(r.use(vec(relic)), '')
  r.state.expedition.cantor = true
  r.save(vec(seal))
  const s = f.load()
  assert.match(s.use(vec(relic)), /Âm Xoa/)
  assert.equal(s.use(vec(relic)), '')
  assert.equal(f.load().state.weapon, 'chime')
  let p = vec(stair)
  s.use(p)
  assert.equal(region(p), 'forest')
  assert.equal(f.load().state.spawn.z, 1683)
})
test('withdraw before boss returns alive with no free loot; subsequent cable restores route', () => {
  const f = fixture(trialState('tang-2')),
    r = f.load(),
    p = vec(camp)
  assert.match(r.use(p), /rút về/)
  assert.equal(p.y, 0)
  assert.equal(r.state.expedition.cores, 0)
  assert.equal(r.use(vec(core)), '')
  let q = vec(shortcut)
  assert.match(f.load().use(q), /Rừng/)
  assert.equal(q.z, 1683)
})
test('forest → reward once → craft → mastery → new floor survives a reload on every boundary', () => {
  const f = fixture(trialState('tang-2'))
  let r = f.load(),
    p = vec(core),
    x = r.state.expedition
  assert.match(r.use(vec(kiln)), /Cần/)
  assert.equal(r.nearby(bridge), null)
  x.hunt = true
  x.guardian = true
  r.save(p)
  r = f.load()
  assert.match(r.use(p), /Hổ phách/)
  assert.equal(r.use(p), '')
  r = f.load()
  assert.equal(r.state.expedition.cores, 1)
  assert.match(r.use(vec(kiln)), /Đã rèn/)
  assert.equal(r.state.expedition.cores, 0)
  assert.equal(r.nearby(bridge), null)
  for (let i = 0; i < 3; i++) practiceHit(r.state.expedition)
  r.save(vec(kiln))
  r = f.load()
  assert.ok(r.state.expedition.awakened)
  assert.equal(r.nearby(bridge), bridge)
  p = vec(bridge)
  r.use(p)
  assert.equal(region(p), 'crown')
  assert.equal(r.nearby(keystone), null)
  r.state.expedition.summit = true
  r.save(p)
  r = f.load()
  assert.match(r.use(vec(keystone)), /ổn định/)
  assert.equal(f.load().state.expedition.sealed, true)
  assert.equal(f.load().nearby(backwoods), backwoods)
})
test('three habitats on same floor change behaviour, composition, loot and suppress cleared hazards', () => {
  const ids = ['tang-2', 'kenh-ngap', 'bao-tu']
  for (const [i, id] of ids.entries()) {
    const r = fixture(trialState(id)).load(),
      x = r.state.expedition,
      e = encounter(x, false)
    assert.equal(e.length, [4, 3, 3][i])
    assert.ok(e.some(([k]) => k === ['rat', 'lurker', 'nest'][i]))
    if (i === 0) {
      assert.ok(forestAlert({ ecoKind: 'rat' }, { x: 0, z: 1698 }, x, true, 6))
      assert.ok(
        !forestAlert({ ecoKind: 'rat' }, { x: -4, z: 1698 }, x, true, 6),
      )
      assert.ok(
        !forestAlert({ ecoKind: 'rat' }, { x: 0, z: 1698 }, x, false, 6),
      )
    }
    if (i === 1) {
      assert.ok(
        !forestAlert({ ecoKind: 'lurker' }, { x: 4, z: 1698 }, x, true, 4),
      )
      assert.ok(
        forestAlert({ ecoKind: 'lurker' }, { x: 0, z: 1698 }, x, false, 4),
      )
    }
    if (i === 2) {
      x.source = true
      assert.ok(!encounter(x, false).some(([k]) => k === 'nest'))
      assert.ok(!forestAlert({ ecoKind: 'spider' }, {}, x, false, 1))
    }
    x.hunt = true
    assert.deepEqual(
      encounter(x, false).map((a) => a[0]),
      ['elder'],
    )
    x.guardian = true
    assert.deepEqual(encounter(x, false), [])
    assert.match(r.use(vec(core)), new RegExp(habitat(x).loot))
    assert.equal(x.trophies[i], 1)
    r.use(vec(rest))
    assert.equal(x.day, i + 2)
    assert.ok(!x.hunt && !x.source && !x.guardian && !x.gathered)
  }
})
test('seventh day rupture appears only after awakening and seal; cannot skip by resting or pay twice', () => {
  const r = fixture(trialState('vo-tang')).load(),
    x = r.state.expedition
  x.gathered = x.guardian = x.hunt = true
  assert.ok(isSurge(x))
  assert.equal(encounter(x, true).length, 3)
  assert.match(r.use(vec(rest)), /vỡ tầng/)
  assert.equal(x.day, 7)
  x.surge = 1
  assert.deepEqual(encounter(x, true), [])
  r.use(vec(rest))
  assert.equal(x.day, 8)
  assert.ok(!isSurge(x))
})
test('forged flags and invalid future spawn grant no weapon, awakening or floor access', () => {
  const f = fixture({
    ...trialState('boss-chuong'),
    gear: ['chime'],
    lit: false,
    spawn: { x: 0, z: 1947 },
    expedition: {
      cantor: true,
      day: 7,
      mastery: 12,
      forged: true,
      awakened: true,
      sealed: true,
    },
  })
  const r = f.load()
  assert.ok(!r.state.gear.includes('chime'))
  assert.ok(!r.state.expedition.forged)
  assert.ok(r.state.spawn.z < 1560)
  for (const [start, lo, hi] of [
    [1683, 1679, 1722],
    [1923, 1919, 1949],
  ]) {
    const v = new T.Vector3(99, -44, start + 80)
    constrain(v, v.clone(), true)
    assert.equal(v.x, 6.7)
    assert.ok(v.z >= lo && v.z <= hi)
    assert.equal(v.y, -4.8)
  }
})
test('both camera rigs can mount Âm Xoa, resolve poses and spend mana once at release', () => {
  const obj = new T.Group(),
    model = gearModel('chime')
  obj.add(model)
  const pose = activePose({ weapon: 'chime' })
  assert.ok(Object.values(pose).every(Number.isFinite))
  articulate(obj, 'chime', pose, {})
  assert.ok(model.children.length >= 7)
  const s = supplies({ mana: 22 }),
    seq = sequence(s)
  assert.ok(seq.start('chime'))
  assert.equal(s.mana, 10)
  assert.ok(!seq.start('chime'))
  assert.equal(s.mana, 10)
})

test('real actor lists close each encounter only once; empty room/death cannot skip objectives', () => {
  const r = fixture(trialState('boss-chuong')).load(),
    x = r.state.expedition
  for (const id of [6, 7, 8]) assert.equal(resolveEncounter(x, id, []), '')
  const wave = (kind) => [{ kind, hp: 1 }]
  const finish = (id, kind, expected) => {
    const pack = wave(kind)
    assert.equal(resolveEncounter(x, id, pack), '')
    pack[0].hp = 0
    assert.equal(resolveEncounter(x, id, pack), expected)
    assert.equal(resolveEncounter(x, id, pack), '')
  }
  finish(6, 'cantor', 'cantor')
  r.use(vec(relic))
  r.use(vec(stair))
  assert.equal(respawnZ(7), 1683)
  assert.equal(r.nearby(bridge), null)
  assert.equal(
    forestAlert({ kind: 'elder' }, { x: 0, z: respawnZ(7) }, x, true, 1),
    false,
  )
  finish(7, 'runner', 'hunt')
  finish(7, 'elder', 'guardian')
  r.use(vec(core))
  r.use(vec(kiln))
  for (let i = 0; i < 3; i++) practiceHit(x)
  r.use(vec(bridge))
  assert.equal(respawnZ(8), 1923)
  finish(8, 'rift', 'summit')
  r.use(vec(keystone))
  x.day = 7
  const prev = x.cores
  finish(8, 'rift', 'surge')
  assert.equal(x.cores, prev + 1)
})
