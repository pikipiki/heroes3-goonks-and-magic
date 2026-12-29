import test from 'node:test'
import assert from 'node:assert/strict'
import { sourceNativeFlags } from '../work/browser-tests/era-native-closed-fixture.mjs'
test('source native flags distinguish living,undead,and nonliving without inferred mind/morale', () => {
  assert.deepEqual(sourceNativeFlags(17), {
    living: true,
    undead: false,
    nonLiving: false,
    mindImmune: false,
    noMorale: false,
    flying: false,
    blocksRetaliation: false,
    attacksAllAdjacent: false,
    chargeImmune: false,
  })
  assert.equal(sourceNativeFlags(394240).undead, true)
  assert.equal(sourceNativeFlags(394240).nonLiving, false)
  assert.equal(sourceNativeFlags(132096).nonLiving, true)
  assert.throws(() => sourceNativeFlags(0))
  assert.throws(() => sourceNativeFlags(262160))
})
test('exact source flyer/shooter and retaliation masks are retained', () => {
  assert.equal(sourceNativeFlags(4119).flying, true)
  const n = sourceNativeFlags(589841, { chargeImmune: true })
  assert.equal(n.blocksRetaliation, true)
  assert.equal(n.attacksAllAdjacent, true)
  assert.equal(n.chargeImmune, true)
})
