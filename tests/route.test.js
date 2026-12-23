import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import {
  items,
  pier,
  beacon,
  base,
  stairs,
  constrain,
  ground,
  route,
} from '../src/world/route.js'
import { cameraLimit } from '../src/render/camera.js'
import { advanceZombies } from '../src/combat/zombies.js'
import { crossedContact, duration } from '../src/combat/rules.js'
import { bladeEmbers } from '../vendor/eteru/embers.js'
import { batchStatic } from '../src/render/batch.js'
function store() {
  let value
  return {
    getItem() {
      return value
    },
    setItem(k, v) {
      value = v
    },
  }
}
test('gated exit, limited backpack, shelter deposit and reload with no duplicated loot', () => {
  const db = store()
  const r = route(db)
  assert.equal(r.nearby(stairs), null)
  r.state.clear = true
  assert.equal(r.nearby(items[0]), null)
  r.use(stairs)
  assert.ok(r.state.open)
  for (const i of items) r.use(i)
  assert.equal(r.state.bag.length, 3)
  assert.equal(r.target(items[3]), base)
  const next = route(db)
  assert.deepEqual(next.state.bag, ['water', 'tin', 'kit'])
  assert.deepEqual(next.available(), [items[3]])
  next.use(base)
  const home = route(db)
  assert.equal(home.state.stash.length, 3)
  assert.equal(home.state.bag.length, 0)
  home.use(items[3])
  home.use(base)
  assert.equal(route(db).target(base), pier)
})
test('blocked storage or damaged save does not prevent play', () => {
  const r = route({
    getItem() {
      return '{'
    },
  })
  r.state.clear = true
  r.use(stairs)
  assert.ok(r.state.open)
  assert.equal(r.state.saved, false)
})
test('no bypass at stair walls, closed door or shop facade', () => {
  for (const [x, z, open] of [
    [0, 11.41, false],
    [3, 11.41, true],
    [2.4, 35.42, true],
  ]) {
    const p = { x, z: z + 0.13, y: ground(z) }
    constrain(p, { x, z }, open)
    assert.ok(p.z < z + 0.06)
  }
})
test('camera shortens at walls and extends in open space', () => {
  const eye = new T.Vector3(),
    goal = new T.Vector3(0, 0, 4)
  const box = new T.Box3(new T.Vector3(-1, -2, 2), new T.Vector3(1, 2, 3))
  assert.equal(cameraLimit(eye, goal, []), 4)
  assert.ok(cameraLimit(eye, goal, [box]) < 2)
})
test('static batching keeps the moving shutter independent', () => {
  const scene = new T.Group(),
    door = new T.Group(),
    box = new T.BoxGeometry(),
    mat = new T.MeshBasicMaterial()
  scene.add(door)
  for (let i = 0; i < 4; i++) scene.add(new T.Mesh(box, mat))
  door.add(new T.Mesh(box, mat))
  batchStatic(scene, [door])
  assert.equal(scene.children.length, 2)
  assert.equal(scene.children[1].count, 4)
  assert.equal(door.children.length, 1)
})
test('live blade embers inherit speed and emit below roof level', () => {
  let emissions = 0
  const emit = bladeEmbers((p, vel, life) => {
    assert.ok(p.y < 0 && vel.x > 0 && life > 0)
    emissions++
  })
  const v = new T.Vector3(1, -3, 1)
  emit({ far: new T.Vector3(0, -3, 1), t: 0 }, { near: v, far: v, t: 1 / 60 })
  assert.equal(emissions, 1)
})
for (const fps of [30, 60, 120]) {
  test('contact and perfect dodge at ' + fps + ' Hz', () => {
    for (const heavy of [false, true]) {
      let remaining = duration(heavy),
        hits = 0
      while (remaining > 0) {
        const next = Math.max(0, remaining - 1 / fps)
        if (crossedContact(remaining, next, heavy)) hits++
        remaining = next
      }
      assert.equal(hits, 1)
    }
    let dodges = 0
    const a = {
      p: new T.Vector3(0, 0, 1),
      hp: 3,
      stun: 0,
      wind: 0.1,
      cd: 0,
      root: new T.Group(),
    }
    for (let i = 0; i < fps * 0.18; i++)
      advanceZombies({
        hero: { p: new T.Vector3() },
        zombies: [a],
        awake: true,
        d: 1 / fps,
        dodge: 0.32 - i / fps,
        fx: {},
        damage() {
          assert.fail('hit while dodging')
        },
        perfect() {
          dodges++
        },
        turn() {},
        pose() {},
        bounds() {},
      })
    assert.equal(dodges, 1)
  })
  test('continuous descent and return at ' + fps + ' Hz', () => {
    const p = new T.Vector3(0, 0, 9)
    for (const direction of [1, -1]) {
      for (let j = 0; j < fps * 5.3; j++) {
        const prev = p.clone()
        p.z += (direction * 5.7) / fps
        constrain(p, prev, true)
        assert.ok(Math.abs(prev.y - p.y) < 0.12)
      }
      assert.equal(p.y, direction > 0 ? -4.8 : 0)
    }
  })
}
test('joint batching preserves local transforms, bone hierarchy and animated cloth', async () => {
  const { batchRig } = await import('../src/render/batch.js')
  const bone = new T.Bone(),
    joint = new T.Bone(),
    cloth = new T.Mesh(),
    mat = new T.MeshStandardMaterial()
  bone.add(cloth, joint)
  for (const x of [-2, 2]) {
    const m = new T.Mesh(new T.BoxGeometry(), mat)
    m.position.x = x
    bone.add(m)
  }
  batchRig([bone, joint], [cloth])
  assert.equal(bone.children.length, 3)
  const merged = bone.children.at(-1)
  merged.geometry.computeBoundingBox()
  assert.equal(merged.geometry.boundingBox.min.x, -2.5)
  assert.equal(merged.geometry.boundingBox.max.x, 2.5)
  assert.equal(cloth.parent, bone)
  assert.equal(joint.parent, bone)
})

test('v0.5 saves extend to the harbor without losing inventory or skipping combat', () => {
  const db = store()
  db.setItem(
    '',
    JSON.stringify({
      clear: true,
      open: true,
      spawn: base,
      stash: ['water', 'tin', 'kit'],
    }),
  )
  const r = route(db)
  assert.equal(r.target(base), pier)
  assert.equal(r.use(beacon), '')
  r.state.pierClear = true
  r.save(pier)
  const again = route(db)
  assert.equal(again.target(pier), beacon)
  assert.ok(again.use(beacon))
  const end = route(db)
  assert.equal(end.state.signal, true)
  assert.equal(end.target(beacon).name, 'Kho 47')
  assert.equal(end.nearby(beacon), null)
  assert.deepEqual(end.state.stash, ['water', 'tin', 'kit'])
  assert.deepEqual(end.available(), [items[3]])
})
test('shop, deck, bridge, beacon and return remain continuous and bounded', () => {
  const p = { x: 0, z: 39, y: -4.8 }
  for (const sign of [1, -1]) {
    for (let i = 0; i < 400; i++) {
      const old = { ...p }
      p.z += sign * 0.1
      constrain(p, old, true)
      assert.equal(p.y, -4.8)
      assert.ok(Math.abs(p.z - old.z) < 0.101)
    }
    assert.ok(Math.abs(p.z - (sign === 1 ? 78.45 : 38.45)) < 0.001)
  }
  for (const [x, z, step] of [
    [2, 42.2, 0.12],
    [5, 43.8, -0.1],
    [7, 58.6, 0.1],
    [5, 68.4, -0.1],
  ]) {
    const point = { x, z: z + step }
    constrain(point, { x, z }, true)
    assert.equal(point.x, x)
    assert.equal(point.z, z)
  }
})

test('mob skin follows a moving joint away from the origin, including dock height', async () => {
  const { skinMob } = await import('../src/render/batch.js')
  const root = new T.Group(),
    torso = new T.Bone(),
    arm = new T.Bone()
  root.add(torso)
  torso.add(arm)
  arm.position.x = 0.37
  const box = new T.BoxGeometry()
  const parts = [torso, arm].map((joint, i) => {
    const mesh = new T.Mesh(
      box,
      new T.MeshStandardMaterial({
        color: i ? 0xaf3c55 : 0x355dad,
        flatShading: true,
      }),
    )
    mesh.position.y = 0.1
    joint.add(mesh)
    return mesh
  })
  root.position.set(3, 0, 52)
  root.updateMatrixWorld(true)
  const rig = new T.Skeleton([torso, arm])
  root.position.y = -4.8
  skinMob({ root, rig })
  const mesh = root.children.find((o) => o.isSkinnedMesh)
  assert.ok(mesh)
  arm.rotation.z = 0.91
  root.position.z += 0.8
  root.rotation.y = 0.52
  root.updateMatrixWorld(true)
  const pos = box.attributes.position
  const v = new T.Vector3().fromBufferAttribute(pos, 0)
  const expected = v
    .clone()
    .applyMatrix4(parts[1].matrix)
    .applyMatrix4(arm.matrixWorld)
  v.fromBufferAttribute(mesh.geometry.attributes.position, pos.count)
  mesh.applyBoneTransform(pos.count, v).applyMatrix4(mesh.matrixWorld)
  assert.ok(v.distanceTo(expected) < 1e-5)
})
