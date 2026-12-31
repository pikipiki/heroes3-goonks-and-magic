import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { compileDwellingExtraServices } from '../scripts/era-bridge/objects/source-dwelling-extra-services.mjs'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type {
  DwellingDefinition,
  DwellingServices,
} from '../scripts/era-bridge/objects/source-dwelling-extra-services.mjs'

const corpus = requireFixture(
  JSON.parse(
    fs.readFileSync('tests/fixtures/tum/creature-corpus.json', 'utf8'),
  ),
  'creatureCorpus',
)

const fields = (id: number): Record<string, number> =>
  Object.fromEntries<number>(
    required(corpus[id + '.cfg'], 'configuration')
      .trim()
      .split(/\r?\n/)
      .map((l) => l.split('=').map((s) => s.trim()))
      .map(([k, v]): [string, number] => [required(k, 'key'), Number(v)]),
  )

function compile(
  id: number,
  input = fields(id),
): DwellingServices & { definition: DwellingDefinition } {
  const definition: DwellingDefinition = { abilities: {} }

  return {
    definition,
    ...compileDwellingExtraServices(
      id,
      input,
      'tum-era:eraCreature' + id,
      definition,
    ),
  }
}

test('original hypnotist modes retain mastery2 and count power, Fortune retains fixed duration6', () => {
  for (const id of [274, 282]) {
    const c = compile(id)

    assert.deepEqual(c.definition.abilities.sourceHypnotist, {
      type: 'SPELLCASTER',
      subtype: 'core:hypnotize',
      val: 2,
    })

    const power = required(c.definition.abilities.sourceHypnotistPower, 'power')

    assert.equal(power.val, 100)
    assert(
      c.pending.some((p) => p.code === 'native-extra-service-proof-required'),
    )
    assert.throws(
      () => compile(id, { ...fields(id), 'Spell 2': 2 }),
      /Changed source/,
    )
  }

  const duration = required(
    compile(288).definition.abilities.sourceFortuneDuration,
    'duration',
  )

  assert.equal(duration.val, 6)
  assert.deepEqual(compile(333).definition.abilities, {})
})
test('intrinsic statuses and Toxic15 have exact source spells rather than broad immunity', () => {
  for (const [id, spell, chance] of [
    [305, 73, 20],
    [310, 71, 30],
    [312, 70, 20],
    [335, 71, 30],
    [336, 71, 30],
    [360, 42, 25],
  ]) {
    if (id === undefined) {
      throw new Error('Missing creature')
    }

    const c = compile(id)

    assert(c.evidence.some((e) => e.spell === spell && e.chance === chance))

    if ([335, 336].includes(id))
      assert.deepEqual(
        Object.values(c.definition.abilities).map((b) => b.subtype),
        ['core:poison', 'core:disease', 'core:paralyze', 'core:acidBreath'],
      )
  }

  const mage = compile(317)
  const discount = required(
    mage.definition.abilities.sourceArmySpellDiscount,
    'discount',
  )

  assert.equal(discount.val, 2)
  assert.deepEqual(mage.runtime, { armySpellCost: {} })
})
