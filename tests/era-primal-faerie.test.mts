import { required } from '../src/browser/required-value.mts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  SOURCE_PRIMAL_FAERIE_CONTRACT,
  reviewedPrimalFaerie,
  SOURCE_FAERIE_POOL,
  SOURCE_DEBUFF_IMMUNITIES,
} from '../scripts/era-bridge/roster8/primal-faerie.mjs'
import { compileCreatureProperties } from '../scripts/era-bridge/creatures/creature-properties.mjs'
import {
  parseCreatureExperience,
  compileCreatureExperience,
} from '../scripts/era-bridge/creatures/crexpbon.mjs'
import { validateRuntimePolicy } from '../scripts/era-bridge/runtime-policy.mjs'

import type { ExperienceCompileOptions } from '../scripts/era-bridge/creatures/crexpbon.mjs'
const cfg =
  'AfterDefendSpell=27\nAfterDefendSpell2=28\nFlags=-2147483501\nLevel=6\nResistance effect=20\nVulnerability effect=9\nSpell 1=8\nSpell 2=7\nSpell 3=2\nCreatureSpellPowerMultiplier=10\nCreatureSpellPowerAdder=1\nisAimedCaster=1\nisFaerie=1\nSktransformer=68\n'
const resolveSpell: (id: number) => string = (id) => 'core:spell' + id
test('Primal source CFG closes only as a whole actor258 contract with exact weighted pool and finite debuff list', () => {
  const options = {
      sourceId: 258,
      contract: SOURCE_PRIMAL_FAERIE_CONTRACT,
      resolveSpell,
    },
    r = reviewedPrimalFaerie(cfg, options)
  assert.equal(
    SOURCE_FAERIE_POOL.reduce((n, x) => n + x.weight, 0),
    100,
  )
  const selectedSpell = SOURCE_FAERIE_POOL.find((x) => x.spell === 15)
  if (selectedSpell === undefined) {
    throw new Error('Missing fixture spell')
  }
  assert.equal(selectedSpell.weight, 10)
  assert.equal(SOURCE_DEBUFF_IMMUNITIES.length, 17)
  assert(!SOURCE_DEBUFF_IMMUNITIES.includes(60))
  assert.equal(
    Object.values(r.abilities).filter((b) => b.type === 'SPELLCASTER').length,
    8,
  )
  assert.equal(
    Object.values(r.abilities).filter((b) => b.type === 'SPELL_IMMUNITY')
      .length,
    17,
  )
  assert.throws(() =>
    reviewedPrimalFaerie(
      cfg.replace('Multiplier=10', 'Multiplier=11'),
      options,
    ),
  )
  assert.throws(() => reviewedPrimalFaerie(cfg, { ...options, sourceId: 257 }))
  assert.throws(() =>
    reviewedPrimalFaerie(cfg, { ...options, contract: undefined }),
  )
  const c = compileCreatureProperties(cfg, {
    sourceCreatureId: 258,
    nativePrimalFaerieContract: SOURCE_PRIMAL_FAERIE_CONTRACT,
    freshDefinition: true,
    analyseOnly: true,
    nativeBiologyContract: 'source-biological-flags-inanimate-v1',
    resolveSpell,
    resolveCreature: (id) => 'core:creature' + id,
  })
  assert.deepEqual(c.policies, [])
  const types = Object.values(c.definition.abilities).map((x) => x.type)
  assert(types.includes('LIVING'))
  assert(types.includes('FLYING'))
  assert(!types.includes('MIND_IMMUNITY'))
  assert(!types.includes('MAGIC_MIRROR'))
})
test('Primal B= requires exact own row and a distinct contract; old crystal contract never silently admits258', () => {
  const installedRows = parseCreatureExperience(
    fs.readFileSync(
      'mod/wake-of-gods/Mods/stackExperience/Content/data/crexpbon.txt',
      'latin1',
    ),
  )
  const values = Array.from({ length: 11 }, (_, i) => Math.min(25, i * 5)),
    row = required(
      parseCreatureExperience([258, 'B', '=', ...values].join('\t'))[0],
      'faerie experience row',
    ),
    rows = [...installedRows.filter((r) => r.creature < 0), row],
    options = {
      creatureId: 258,
      installedRows,
      nativeExperienceProfile: true,
      rankZero: 'intrinsic',
    } satisfies ExperienceCompileOptions
  assert(
    !compileCreatureExperience(rows, {
      ...options,
      experienceCrystal: 'source-crystal-experience-v1',
    }).ok,
  )
  const r = compileCreatureExperience(rows, {
    ...options,
    experiencePrimalFaerie: SOURCE_PRIMAL_FAERIE_CONTRACT,
  })
  assert(r.ok)
  if (r.runtimeBindings[0] === undefined) {
    throw new Error('Expected fixture value')
  }

  assert.equal(r.runtimeBindings[0].contract, SOURCE_PRIMAL_FAERIE_CONTRACT)
  assert.throws(() =>
    validateRuntimePolicy({
      schemaVersion: 1,
      creatures: { 'tum-era:eraCreature257': { physicalBlock: { values } } },
    }),
  )
  assert.doesNotThrow(() =>
    validateRuntimePolicy({
      schemaVersion: 1,
      creatures: {
        'tum-era:eraCreature258': {
          physicalBlock: { values },
          spellDamageInversion: {},
        },
      },
    }),
  )
})
test('Quarter signed spell damage matches original arithmetic shifts without signed overflow', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'source-faerie-quarter-'))
  try {
    fs.writeFileSync(
      dir + '/x.cpp',
      `#include "${path.resolve('work/vcmi-wasm/lib/era/EraPrimalFaerieRule.h')}"\n#include <cassert>\n#include <limits>\nint main(){using era_bridge::sourceQuarterSpellDamage;assert(sourceQuarterSpellDamage(0)==0);assert(sourceQuarterSpellDamage(3)==0);assert(sourceQuarterSpellDamage(4)==-1);assert(sourceQuarterSpellDamage(11)==-2);assert(sourceQuarterSpellDamage(-1)==0);assert(sourceQuarterSpellDamage(-2)==1);assert(sourceQuarterSpellDamage(-6)==2);assert(sourceQuarterSpellDamage(2147483647)==-536870911);assert(sourceQuarterSpellDamage(-2147483648LL)==536870912);sourceQuarterSpellDamage(std::numeric_limits<long long>::min());}`,
    )
    execFileSync('c++', [
      '-std=c++17',
      '-fsanitize=undefined',
      dir + '/x.cpp',
      '-o',
      dir + '/x',
    ])
    execFileSync(dir + '/x')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
