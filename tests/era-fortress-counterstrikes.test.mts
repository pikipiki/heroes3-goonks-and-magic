import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { validateRuntimePolicy } from '../scripts/era-bridge/runtime-policy.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  reviewedFortress,
  SOURCE_FORTRESS_CONTRACT,
} from '../scripts/era-bridge/roster8/fortress-counterstrikes.mjs'
import { compileCreatureProperties } from '../scripts/era-bridge/creatures/creature-properties.mjs'
import {
  compileCreatureExperience,
  parseCreatureExperience,
} from '../scripts/era-bridge/creatures/crexpbon.mjs'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const proof = requireFixture(
    JSON.parse(
      fs.readFileSync(
        new URL(
          '../outputs/wog-priorities-0.4.147/fortress-source/source.json',
          import.meta.url,
        ),
      ),
    ),
    'creatureConfigs',
  ),
  cfg = (id: number) => required(proof.cfg[id], 'creature configuration').text

test('whole353/354 source contract keeps distinct inanimate nature, fear and two counters without generic unblock', () => {
  for (const id of [353, 354]) {
    const opts = {
      sourceCreatureId: id,
      nativeFortressContract: SOURCE_FORTRESS_CONTRACT,
      nativeBiologyContract: 'source-biological-flags-inanimate-v1',
      freshDefinition: true,
      analyseOnly: true,
      resolveTown: () => 'core:fortress',
      resolveCreature: (n: number) => 'source:creature' + n,
    }
    const compiled = compileCreatureProperties(cfg(id), opts)

    assert.deepEqual(compiled.policies, [])

    const a = Object.values(compiled.definition.abilities)

    assert(a.some((b) => b.type === 'ERA_SOURCE_INANIMATE'))
    assert(
      !a.some((b) =>
        [
          'LIVING',
          'NON_LIVING',
          'UNDEAD',
          'MIND_IMMUNITY',
          'NO_MORALE',
          'UNLIMITED_RETALIATIONS',
        ].includes(b.type),
      ),
    )

    if (id === 354) {
      assert(a.some((b) => b.type === 'ADDITIONAL_RETALIATION' && b.val === 1))
      assert(a.some((b) => b.type === 'FEARFUL' && b.val === 0))
      assert(
        a.some(
          (b) =>
            b.type === 'FEARFUL' &&
            b.val === 10 &&
            b.stacking === 'eraSourceFear:354:v1',
        ),
      )
    }

    assert.throws(
      () =>
        reviewedFortress(
          cfg(id).replace('CounterstrikeFury=1', 'CounterstrikeFury=0'),
          { sourceId: id, contract: SOURCE_FORTRESS_CONTRACT },
        ),
      /Unreviewed/,
    )
  }
})
test('queued poison accepts only exact own353/354 rank laws; R10Leviathan95 differs from Serpent50', () => {
  for (const id of [353, 354]) {
    const values = Array.from({ length: 11 }, (_, i) =>
      id === 354 ? Math.min(95, i * 10) : i * 5,
    )
    const row = parseCreatureExperience([id, 'c', '#71', ...values].join('\t'))
    const c = compileCreatureExperience(row, {
      creatureId: id,
      rankZero: 'intrinsic',
      installedRows: [],
      nativeExperienceProfile: true,
      experienceFortress: SOURCE_FORTRESS_CONTRACT,
      resolveSpell: () => 'core:poison',
    })

    assert.equal(c.runtimeBindings.length, 1)

    if (c.runtimeBindings[0] === undefined) {
      throw new Error('Missing poison binding')
    }

    assert.deepEqual(c.runtimeBindings[0].rankChances, values)

    const noOpt = compileCreatureExperience(row, {
      creatureId: id,
      rankZero: 'intrinsic',
      installedRows: [],
      nativeExperienceProfile: true,
      resolveSpell: () => 'core:poison',
    })

    assert(
      noOpt.diagnostics.some(
        (d) => d.code === 'source-c78-requires-explicit-native-contract',
      ),
    )
  }
})

test('generic source71 query stays Boolean per original army and never aliases its naval parent136', () => {
  const root = path.resolve(
      'work/vcmi-wasm/lib/era/EraCreatureArtifactRuntime.h',
    ),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-fortress-query-'))

  try {
    fs.writeFileSync(
      dir + '/test.cpp',
      `#include "${root}"
#include <cassert>
int main(){using namespace era_bridge;std::vector<OriginalArmyArtifactMimic> army{{1,71},{50,71}};assert(originalArmyHasMimic(true,army,71));assert(!originalArmyHasMimic(true,army,136));assert(!originalArmyHasMimic(false,army,71));assert(!originalArmyHasMimic(true,{{0,71},{-1,71}},71));}`,
    )
    execFileSync('clang++', [
      '-std=c++17',
      '-fsanitize=undefined',
      dir + '/test.cpp',
      '-o',
      dir + '/test',
    ])
    execFileSync(dir + '/test')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }

  const policy = (id: string) => ({
    schemaVersion: 1,
    creatures: { [id]: { artifactMimic: { artifact: 71 } } },
  })

  assert.doesNotThrow(() =>
    validateRuntimePolicy(policy('tum-era:eraCreature354')),
  )
  assert.throws(() => validateRuntimePolicy(policy('tum-era:eraCreature353')))
  assert.throws(() => validateRuntimePolicy(policy('other:eraCreature354')))
})
