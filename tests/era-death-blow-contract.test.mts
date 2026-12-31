import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createSourceDeathBlowBinding } from '../scripts/era-bridge/creatures/death-blow-contract.mjs'
import { compileCreatureProperties } from '../scripts/era-bridge/creatures/creature-properties.mjs'
import {
  parseCreatureExperience,
  compileCreatureExperience,
} from '../scripts/era-bridge/creatures/crexpbon.mjs'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'
import type { ExperienceCompileOptions } from '../scripts/era-bridge/creatures/crexpbon.mjs'

declare const JSON: NodeFixtureJson

const binding = (
    sourceId: number,
    kind: 'cfg' | 'xp',
  ): ReturnType<typeof createSourceDeathBlowBinding> =>
    createSourceDeathBlowBinding({
      contract: 'source-deathblow-crt-v1',
      sourceId,
      nativeId:
        sourceId === 238
          ? 'tum-era:ancestralBehemoth'
          : 'tum-era:eraCreature' + sourceId,
      kind,
      nativeExperienceProfile: true,
    }),
  fixture = requireFixture(
    JSON.parse(
      fs.readFileSync(
        new URL('./fixtures/tum/experience-corpus.json', import.meta.url),
      ),
    ),
    'experienceCorpus',
  ),
  negative = parseCreatureExperience(fixture.source).filter(
    (r) => r.creature < 0,
  ),
  installedRows = parseCreatureExperience(fixture.installed)

test('CFG DeathBlow requires explicit actor/profile/CRT operation binding, not a permissive callback', () => {
  const opts = {
    freshDefinition: true,
    sourceBinaryParity: true,
    sourceCreatureId: 318,
    nativeExperienceProfile: true,
  }

  assert.throws(
    () => compileCreatureProperties('DeathBlow=25', opts),
    /UNBOUND_RUNTIME_POLICY/,
  )
  assert.throws(
    () =>
      compileCreatureProperties('DeathBlow=25', {
        ...opts,
        runtimeBindings: {
          'era-death-blow-crt': {
            validate: () => true,
            implementation: 'fake',
            evidence: ['fake'],
          },
        },
      }),
    /UNBOUND_RUNTIME_POLICY/,
  )

  const r = compileCreatureProperties('DeathBlow=25', {
    ...opts,
    deathBlowCRT: binding(318, 'cfg'),
  })

  assert(r.ready)

  if (r.definition.abilities.amethyst_DeathBlow === undefined) {
    throw new Error('Missing ability')
  }

  assert.equal(
    r.definition.abilities.amethyst_DeathBlow.type,
    'DOUBLE_DAMAGE_CHANCE',
  )
  assert.equal(r.definition.abilities.amethyst_DeathBlow.val, 25)

  if (r.policies[0] === undefined) {
    throw new Error('Missing policy')
  }

  if (
    typeof r.policies[0].binding !== 'object' ||
    r.policies[0].binding === null
  ) {
    throw new Error('Missing binding')
  }

  if (!('operation' in r.policies[0].binding)) {
    throw new Error('Missing operation')
  }

  assert.equal(r.policies[0].binding.operation, 'deathBlowCRT')
  assert.throws(
    () =>
      compileCreatureProperties('DeathBlow=25', {
        ...opts,
        nativeExperienceProfile: false,
        deathBlowCRT: binding(318, 'cfg'),
      }),
    /INVALID_DEATH_BLOW_BINDING/,
  )
  assert.throws(() => binding(319, 'cfg'), /binding-required/)

  const powerful = required(
    compileCreatureProperties('DeathBlow=50', {
      ...opts,
      sourceCreatureId: 238,
      deathBlowCRT: binding(238, 'cfg'),
    }).definition.abilities.amethyst_DeathBlow,
    'ability',
  )

  assert.equal(powerful.val, 50)
})
test('XP DeathBlow preserves exact319 R0/R10 and361ranks, and returns required runtime enrollment', () => {
  for (const [id, values] of [
    [319, [1, 1, 2, 3, 4, 5, 10, 15, 20, 25, 30]],
    [361, [0, 2, 5, 7, 10, 12, 15, 17, 20, 22, 25]],
  ] satisfies [number, number[]][]) {
    const row = {
        creature: id,
        code: 'e',
        modifier: '=',
        values,
        source: 'sourceDeathBlow',
        line: 1,
      },
      opts: ExperienceCompileOptions = {
        creatureId: id,
        installedRows,
        rankZero: 'intrinsic',
        nativeExperienceProfile: true,
      }
    const fail = compileCreatureExperience([...negative, row], opts)

    assert(!fail.ok)
    assert.equal(fail.definition, null)

    const r = compileCreatureExperience([...negative, row], {
      ...opts,
      deathBlowCRT: binding(id, 'xp'),
    })

    assert(r.ok)
    assert.equal(r.runtimeBindings.length, 1)

    if (r.runtimeBindings[0] === undefined) {
      throw new Error('Missing enrollment')
    }

    assert.equal(r.runtimeBindings[0].operation, 'deathBlowCRT')
    assert.equal(r.runtimeBindings[0].nativeId, 'tum-era:eraCreature' + id)
    assert.deepEqual(r.runtimeBindings[0].parameters, {})
    assert.equal(r.requirements.deathBlowCRT, 'source-deathblow-crt-v1')
    assert.equal(r.requirements.experienceStatusSelectors, undefined)

    const intrinsic = Object.values(r.definition.abilities)
        .filter((b) => b.type === 'DOUBLE_DAMAGE_CHANCE')
        .reduce((n, b) => n + required(b.val, 'chance'), 0),
      xp = r.definition.stackExperience.find(
        (x) => x.bonus.type === 'DOUBLE_DAMAGE_CHANCE',
      )

    assert.equal(intrinsic, values[0])

    if (xp === undefined || typeof xp.values[9] !== 'number') {
      throw new Error('Missing final rank')
    }

    assert.equal(intrinsic + xp.values[9], values[10])
    assert.equal(
      compileCreatureExperience([...negative, row, row], {
        ...opts,
        deathBlowCRT: binding(id, 'xp'),
      }).ok,
      false,
    )
  }
})
