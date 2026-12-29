import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  reviewedRustDragonling,
  SOURCE_RUST_DRAGONLING_CONTRACT,
} from '../scripts/era-bridge/roster8/rust-dragonling.mjs'
import { compileCreatureProperties } from '../scripts/era-bridge/creatures/creature-properties.mjs'
const text = 'DoNotGenerate=1\nFlags=-2147483501\nLevel=4\nSpell effect=8',
  options = { sourceId: 344, contract: SOURCE_RUST_DRAGONLING_CONTRACT }
test('Rust Dragonling maps only source queued80, independently of acid damage ATT_DISRUPT', () => {
  const whole = reviewedRustDragonling(text, options)
  assert.deepEqual(whole.consumedKeys, ['Spell effect'])
  assert.equal(whole.featurePolicy.creature, 'tum-era:eraCreature344')
  assert.throws(
    () => reviewedRustDragonling(text + '\nAttack effect=4', options),
    /Unreviewed/,
  )
  assert.throws(
    () => reviewedRustDragonling(text.replace('effect=8', 'effect=7'), options),
    /Unreviewed/,
  )
  const c: {
    definition: {
      abilities: Record<string, { type?: string }>
      special?: boolean
    }
    policies: unknown[]
  } = compileCreatureProperties(text, {
    sourceCreatureId: 344,
    freshDefinition: true,
    analyseOnly: true,
    nativeExperienceProfile: true,
    nativeBiologyContract: 'source-biological-flags-v1',
    nativeRandomExclusionContract: 'source-random-exclusion-v1',
    nativeRustDragonlingContract: options.contract,
  })
  assert.equal(c.policies.length, 0)
  assert.equal(c.definition.special, true)
  assert(
    !Object.values(c.definition.abilities).some(
      (a) => a.type === 'ACID_BREATH',
    ),
  )
})
test(
  'original344 CFG matches exact source contract',
  { skip: !process.env.TUM_SOURCE },
  () => {
    assert.equal(
      reviewedRustDragonling(
        fs.readFileSync(
          process.env.TUM_SOURCE + '/Data/Creatures/344.cfg',
          'utf8',
        ),
        options,
      ).source.selector,
      8,
    )
  },
)
