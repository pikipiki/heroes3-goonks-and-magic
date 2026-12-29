import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  reviewedFaerieDragonling,
  SOURCE_FAERIE_DRAGONLING_CONTRACT,
} from '../scripts/era-bridge/roster8/faerie-dragonling.mjs'
import { compileCreatureProperties } from '../scripts/era-bridge/creatures/creature-properties.mjs'
const text =
  'DoNotGenerate=1\nFlags=-2147483501\nLevel=4\nSpell 1=8\nSpell 2=7\nSpell 3=2\nCreatureSpellPowerAdder=1\nisAimedCaster=1\nisFaerie=1'
const options = {
  sourceId: 343,
  contract: SOURCE_FAERIE_DRAGONLING_CONTRACT,
  resolveSpell: (id: number): string => 'core:s' + id,
}
test('source343 needs exact whole CFG, with separate random exclusion and no258 absorption or debuff immunities', () => {
  const r = reviewedFaerieDragonling(text, options)
  assert.equal(r.source.activePower, 'currentCount+1')
  assert.equal(
    Object.values(r.abilities).filter((a) => a.type === 'SPELLCASTER').length,
    8,
  )
  assert.equal(
    Object.values(r.abilities)
      .filter(
        (a): a is { type: 'SPELLCASTER'; val: number; addInfo: number } =>
          a.type === 'SPELLCASTER',
      )
      .reduce((n, a) => n + a.addInfo, 0),
    100,
  )
  assert(!Object.values(r.abilities).some((a) => a.type === 'SPELL_IMMUNITY'))
  assert.throws(
    () => reviewedFaerieDragonling(text.replace('Adder=1', 'Adder=2'), options),
    /Unreviewed/,
  )
  assert.throws(
    () => reviewedFaerieDragonling(text + '\nisTeleporter=1', options),
    /Unreviewed/,
  )
  const compiled: {
    definition: { abilities: {}; special?: boolean }
    policies: readonly unknown[]
  } = compileCreatureProperties(text, {
    sourceCreatureId: 343,
    freshDefinition: true,
    analyseOnly: true,
    nativeExperienceProfile: true,
    nativeBiologyContract: 'source-biological-flags-v1',
    nativeRandomExclusionContract: 'source-random-exclusion-v1',
    nativeFaerieDragonlingContract: options.contract,
    resolveSpell: options.resolveSpell,
  })
  assert.equal(compiled.definition.special, true)
  assert.equal(compiled.policies.length, 0)
})
test(
  'installed original343 CFG matches reviewed whole contract',
  { skip: !process.env.TUM_SOURCE },
  () => {
    assert.equal(
      reviewedFaerieDragonling(
        fs.readFileSync(
          process.env.TUM_SOURCE + '/Data/Creatures/343.cfg',
          'utf8',
        ),
        options,
      ).featurePolicy.creature,
      'tum-era:eraCreature343',
    )
  },
)
