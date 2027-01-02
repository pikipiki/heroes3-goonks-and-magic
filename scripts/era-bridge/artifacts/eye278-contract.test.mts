import { requireFixture } from '../../../tests/quality/node-fixture.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { admittedEmeraldEndpoints } from './eye278-contract.mjs'
import type { NodeFixtureJson } from '../../../tests/quality/node-fixture.types.mts'
import type { EyeRecipe } from './eye278-contract.mjs'

declare const JSON: NodeFixtureJson
const parts = [273, 274, 276, 277].map((n) => 'tum-era:artifact' + n),
  def: EyeRecipe = {
    components: parts,
    bonuses: {
      DamageMin: {
        type: 'CREATURE_DAMAGE',
        subtype: 'creatureDamageMin',
        val: 5,
      },
      DamageMax: {
        type: 'CREATURE_DAMAGE',
        subtype: 'creatureDamageMax',
        val: 5,
      },
    },
  },
  policy = {
    schemaVersion: 2,
    contract: 'source-eye278-direct-ids-v2',
    artifact: 'tum-era:artifact278',
    parts,
    sourceCfgSha256: requireFixture(
      JSON.parse(
        fs.readFileSync(new URL('./eye278-source-pins.json', import.meta.url)),
      ),
      'eyeSourcePins',
    ).sha256,
  }

test('Exact opted-in278 uses its original two bonuses and rejects old compensation', () => {
  assert(admittedEmeraldEndpoints(278, def, { eye278Policy: policy }))
  assert(admittedEmeraldEndpoints(278, def))

  const compensated = structuredClone(def)

  compensated.bonuses.oldComp = {
    type: 'CREATURE_DAMAGE',
    subtype: 'creatureDamageMin',
    val: -3,
  }
  assert(!admittedEmeraldEndpoints(278, compensated, { eye278Policy: policy }))

  const changedPolicy = structuredClone(policy)

  changedPolicy.sourceCfgSha256[0] = '0'.repeat(64)
  assert(!admittedEmeraldEndpoints(278, def, { eye278Policy: changedPolicy }))

  for (const id of [273, 274, 275, 276, 277])
    assert(!admittedEmeraldEndpoints(id, def, { eye278Policy: policy }))
})
test('Changed signs, totals, recipe, count or percent type cannot broaden admission', () => {
  for (const mutate of [
    (d: EyeRecipe) => (d.bonuses.DamageMin.val = 6),
    (d: { bonuses: Partial<EyeRecipe['bonuses']> }) =>
      delete d.bonuses.DamageMin,
    (d: EyeRecipe) => d.components.push('core:centaurAxe'),
    (d: EyeRecipe) => (d.bonuses.extra = { ...d.bonuses.DamageMin, val: 0 }),
    (d: EyeRecipe) => (d.bonuses.DamageMax.valueType = 'PERCENT_TO_BASE'),
  ]) {
    const bad = structuredClone(def)

    mutate(bad)
    assert(!admittedEmeraldEndpoints(278, bad, { eye278Policy: policy }))
  }
})
test('Previous two-bonus278 and ordinary275 preserve their original admission', () => {
  const old = {
    bonuses: {
      low: { type: 'CREATURE_DAMAGE', subtype: 'creatureDamageMin', val: 5 },
      high: { type: 'CREATURE_DAMAGE', subtype: 'creatureDamageMax', val: 5 },
    },
  }

  assert(admittedEmeraldEndpoints(278, old))
  assert(!admittedEmeraldEndpoints(278, old, { eye278Policy: policy }))
  assert(
    admittedEmeraldEndpoints(275, {
      bonuses: {
        low: { type: 'CREATURE_DAMAGE', subtype: 'creatureDamageMin', val: 2 },
      },
    }),
  )
})
