import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.js'
import { repel } from '../src/combat/pulse.js'
import { knockback } from '../src/combat/rules.js'
import { actionKeys } from '../src/input/controls.js'

test('pulse leaves a boss winding up and still stuns ordinary mobs', () => {
  const mob = (extra) => ({
    p: new T.Vector3(0, 0, 2),
    hp: 10,
    wind: 0.6,
    stun: 0,
    cd: 0,
    ...extra,
  })
  const boss = mob({ boss: true }),
    walker = mob()
  repel({ p: new T.Vector3() }, [boss, walker], () => {})
  assert.deepEqual(
    [boss.wind, boss.stun, boss.cd, boss.push],
    [0.6, 0, 0, undefined],
  )
  assert.equal(walker.wind, 0)
  assert.ok(walker.stun > 0 && walker.push)
})

test('knockback keeps the 1 and 2 damage distances without a jump between', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' != ' + b)
  near(knockback(1), 0.32)
  near(knockback(2), 0.84)
  near(knockback(7), 0.84)
  near(knockback(1.1), 0.372)
  near(knockback(0.5), 0.16)
})

test('no action sits on a modifier the browser uses for shortcuts', () => {
  for (const code of Object.keys(actionKeys))
    assert.doesNotMatch(code, /^(Control|Meta|Alt)/)
  assert.equal(actionKeys.KeyL, 0)
  assert.equal(actionKeys.KeyX, 0)
})
