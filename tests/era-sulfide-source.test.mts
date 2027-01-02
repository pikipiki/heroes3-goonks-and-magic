import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  SOURCE_SULFIDE_CONTRACT,
  SULFIDE_REGENERATION,
  reviewedSulfide,
} from '../scripts/era-bridge/roster8/sulfide-source.mjs'
import { compileCreatureProperties } from '../scripts/era-bridge/creatures/creature-properties.mjs'
import {
  compileCreatureExperience,
  parseCreatureExperience,
} from '../scripts/era-bridge/creatures/crexpbon.mjs'
import type { ExperienceCompileOptions } from '../scripts/era-bridge/creatures/crexpbon.mjs'
const cfg =
  'ResGen_Type=3\nResGen_Amount=1\nFlags=-2147483493\nLevel=6\nSpell effect=8\nAttack effect=4\nResistance effect=15\nFearless=1\nSktransformer=68\nPoison=100\nAging=100\nParalyze=100\nParalyzeChance=3\nisHellHydra=1'
const resolveSpell = (id: number) => {
  const spellNames: Record<number, string> = {
    71: 'poison',
    73: 'disease',
    74: 'paralyze',
    80: 'acidBreathDefense',
  }
  return 'core:' + (spellNames[id] || 'spell' + id)
}
test('whole339 compiler consumes only exact CFG and leaves Age outside Toxic15', () => {
  const r = reviewedSulfide(cfg, {
    sourceId: 339,
    contract: SOURCE_SULFIDE_CONTRACT,
    resolveSpell,
  })
  assert.equal(Object.keys(r.abilities).length, 4)
  assert(
    !Object.values(r.abilities).some(
      (a: { subtype: string }) => a.subtype === 'core:age',
    ),
  )
  assert.deepEqual(r.runtime.dailyResources, {
    resource: 'core:sulfur',
    amount: 1,
    goldPerCreature: 0,
  })
  const c = compileCreatureProperties(cfg, {
    freshDefinition: true,
    sourceCreatureId: 339,
    nativeSulfideContract: SOURCE_SULFIDE_CONTRACT,
    nativeBiologyContract: 'source-biological-flags-v1',
    sourceBinaryParity: true,
    resolveSpell,
    resolveCreature: (id: number) => 'core:boneDragon',
  })
  assert(c.ready)
  assert.equal(c.policies.length, 0)
  assert.throws(() =>
    reviewedSulfide(cfg.replace('ParalyzeChance=3', 'ParalyzeChance=4'), {
      sourceId: 339,
      contract: SOURCE_SULFIDE_CONTRACT,
      resolveSpell,
    }),
  )
})
test('339 XP irregular r50 requires explicit scoped contract and rejects changed ranks', () => {
  const defaults = parseCreatureExperience(
      fs.readFileSync(
        'mod/wake-of-gods/Mods/stackExperience/Content/data/crexpbon.txt',
        'utf8',
      ),
    ).filter((r) => r.creature < 0),
    rows = [
      ...defaults,
      {
        creature: 339,
        code: 'r',
        modifier: '#50',
        values: [...SULFIDE_REGENERATION],
      },
    ],
    options: ExperienceCompileOptions = {
      creatureId: 339,
      rankZero: 'intrinsic',
      nativeExperienceProfile: true,
      installedRows: defaults,
    }
  assert(!compileCreatureExperience(rows, options).ok)
  const c = compileCreatureExperience(rows, {
    ...options,
    experienceSulfide: SOURCE_SULFIDE_CONTRACT,
  })
  assert(c.ok)
  if (c.runtimeBindings[0] === undefined) {
    throw new Error('Missing regeneration binding')
  }
  if (c.runtimeBindings[0].service === undefined) {
    throw new Error('Missing regeneration service')
  }
  assert.equal(c.runtimeBindings[0].service.chancePercent, 50)
  assert.deepEqual(c.runtimeBindings[0].service.values, SULFIDE_REGENERATION)
  required(rows.at(-1), 'sulfide rank row').values[7] = 126
  assert(
    !compileCreatureExperience(rows, {
      ...options,
      experienceSulfide: SOURCE_SULFIDE_CONTRACT,
    }).ok,
  )
})
