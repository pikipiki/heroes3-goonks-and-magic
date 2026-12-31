import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  parseCreatureExperience,
  compileCreatureExperience,
} from '../scripts/era-bridge/creatures/crexpbon.mjs'
import type { ExperienceCompileOptions } from '../scripts/era-bridge/creatures/crexpbon.mjs'
declare const JSON: { parse(text: Buffer): unknown }
const fixture = JSON.parse(
  fs.readFileSync(
    new URL('./fixtures/tum/experience-corpus.json', import.meta.url),
  ),
)
if (fixture === null || typeof fixture !== 'object') {
  throw new Error('Invalid experience fixture')
}
if (!('source' in fixture) || typeof fixture.source !== 'string') {
  throw new Error('Missing source experience')
}
if (!('installed' in fixture) || typeof fixture.installed !== 'string') {
  throw new Error('Missing installed experience')
}
const source = parseCreatureExperience(fixture.source),
  installedRows = parseCreatureExperience(fixture.installed),
  negative = source.filter((r) => r.creature < 0),
  row = {
    creature: 315,
    code: 'b',
    modifier: '=',
    values: [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40],
    source: 'source-b-v1',
    line: 1,
  },
  options: ExperienceCompileOptions = {
    creatureId: 315,
    installedRows,
    rankZero: 'intrinsic',
    nativeExperienceProfile: true,
  }
test('XP defense fails closed without an explicit native adapter and never silently uses the legacy formula', () => {
  const r = compileCreatureExperience([...negative, row], options)
  assert.equal(r.ok, false)
  assert(
    r.diagnostics.some(
      (d) => d.code === 'source-experience-defense-adapter-required',
    ),
  )
  assert.equal(r.definition, null)
})
test('audited XP b emits dedicated rational defense reduction and rejects unqualified actors or duplicate rows', () => {
  const opts = {
      ...options,
      experienceDefenseReduction: 'source-experience-defense-v1',
    },
    r = compileCreatureExperience([...negative, row], opts)
  assert(r.ok)
  assert.deepEqual(r.definition.stackExperience, [
    {
      bonus: {
        type: 'ERA_EXPERIENCE_DEFENSE_REDUCTION',
        valueType: 'ADDITIVE_VALUE',
      },
      values: row.values.slice(1),
    },
  ])
  assert(
    !r.definition.stackExperience.some(
      (x) => x.bonus.type === 'ENEMY_DEFENCE_REDUCTION',
    ),
  )
  assert.equal(
    compileCreatureExperience([...negative, row, row], opts).ok,
    false,
  )
  assert.equal(
    compileCreatureExperience([...negative, { ...row, creature: 239 }], {
      ...opts,
      creatureId: 239,
    }).ok,
    false,
  )
})
