import test from 'node:test'
import assert from 'node:assert/strict'
import {
  classifySourceBiology,
  nativeBiologyContract,
} from '../scripts/era-bridge/creatures/biology.mjs'
import { compileCreatureProperties } from '../scripts/era-bridge/creatures/creature-properties.mjs'
const opt = { freshDefinition: true, analyseOnly: true, nativeBiologyContract }
test('explicit living/undead/nonliving categories preserve source mind and morale constraints', () => {
  for (const [mask, nature] of [
    [16, 'LIVING'],
    [394240, 'UNDEAD'],
    [132096, 'NON_LIVING'],
  ]) {
    const category = classifySourceBiology(mask)
    assert.equal(category.closed, true)
    assert.equal(category.nature, nature)
    const r = compileCreatureProperties('Flags=' + mask, opt)
    assert.equal(r.policies.length, 0)
    assert(Object.values(r.definition.abilities).some((b) => b.type === nature))
    assert.equal(
      r.ready,
      false,
      'Opt-in category proof does not assert whole binary parity',
    )
  }
})
test('strict default and unknown optin cannot silently admit flags', () => {
  assert.equal(
    compileCreatureProperties('Flags=132096', {
      freshDefinition: true,
      analyseOnly: true,
    }).policies.length,
    1,
  )
  assert.throws(
    () =>
      compileCreatureProperties('Flags=16', {
        ...opt,
        nativeBiologyContract: 'guessed',
      }),
    /Unknown/,
  )
})
test('nonliving without mind or without noMorale stays an obligation', () => {
  for (const mask of [0, 131074, 1024, 262144]) {
    assert.equal(classifySourceBiology(mask).closed, false)
    assert(compileCreatureProperties('Flags=' + mask, opt).policies.length)
  }
})
test('contradictory ALIVE plus UNDEAD is rejected explicitly', () => {
  assert.equal(
    classifySourceBiology(0x40010).error,
    'CONFLICTING_BIOLOGY_FLAGS',
  )
  assert.throws(
    () => compileCreatureProperties('Flags=262160', opt),
    /CONFLICTING_BIOLOGY_FLAGS/,
  )
})
test('native biology does not discharge siege or other residual flag behavior', () => {
  const r = compileCreatureProperties('Flags=80', opt)
  assert(r.policies.length)
  if (r.policies[0] === undefined) {
    throw new Error('Expected fixture value')
  }

  if (r.policies[0].parameters.residualBits === undefined) {
    throw new Error('Missing fixture residual flags')
  }
  assert(r.policies[0].parameters.residualBits.includes(6))
})
