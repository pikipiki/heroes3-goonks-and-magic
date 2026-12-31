import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  validateDragonlingEvolution,
  EVOLUTION_NATIVE_CONTROLS,
} from '../scripts/era-bridge/roster8/dragonling-evolution-validation.mjs'
import {
  sourceDragonlingEvolutionPolicy,
  SOURCE_DRAGONLING_EVOLUTION_CONTRACT,
} from '../scripts/era-bridge/roster8/dragonling-evolution-source.mjs'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const actual = requireFixture(
    JSON.parse(
      fs.readFileSync(
        new URL(
          '../outputs/wog-priorities-0.4.147/native-dragonling-daily-evolution.json',
          import.meta.url,
        ),
      ),
    ),
    'dragonDaily',
  ),
  hash = actual.report.dragonlingStage.definitionSha256

test('all actual native evolution controls pass; missing controls fail closed', () => {
  assert.equal(validateDragonlingEvolution(actual, hash), true)

  for (const key of EVOLUTION_NATIVE_CONTROLS) {
    const changed = structuredClone(actual)

    delete changed.report[key]
    assert.throws(() => validateDragonlingEvolution(changed, hash), key)
  }

  assert.throws(() => validateDragonlingEvolution(actual, '0'.repeat(64)))
})
test('owner reset, town evolution, lost banner and changed Emerald order are rejected', () => {
  for (const mutate of [
    (p: typeof actual) => {
      p.report.dragonlingOwningPlayerOnly.observed.totalExperience = 0
    },
    (p: typeof actual) => {
      required(
        p.report.dragonlingTownArmyExcluded.townAfter.armies.find(
          (a) =>
            a.id === p.report.dragonlingTownArmyExcluded.before.towns[0].id,
        ),
        'entry',
      ).slots[1].key = 'core:rustDragon'
    },
    (p: typeof actual) => {
      required(
        required(
          p.report.dragonlingDailyThresholdCountBanner.after.troopEquipment.troops.find(
            (t) => t.slot === 2,
          ),
          'entry',
        ).equipped,
        'equipment',
      ).id = -1
    },
    (p: typeof actual) => {
      p.report.dragonlingEmeraldBeforeEvolution.after.armies[0].slots[0].key =
        'core:fairieDragon'
    },
  ]) {
    const changed = structuredClone(actual)

    mutate(changed)
    assert.throws(() => validateDragonlingEvolution(changed, hash))
  }
})
test('production registration must be explicit for every source actor', () => {
  const actorContracts: Record<
      number,
      {
        complete: boolean
        nativeValidated: boolean
        nativeId: string
        active?: boolean
      }
    > = Object.fromEntries(
      [341, 342, 343, 344, 345].map((id) => [
        id,
        {
          complete: true,
          nativeValidated: true,
          nativeId: 'tum-era:eraCreature' + id,
          active: true,
        },
      ]),
    ),
    options = {
      contract: SOURCE_DRAGONLING_EVOLUTION_CONTRACT,
      rebornEnabled: false,
      actorContracts,
    }

  delete required(actorContracts[343], 'actor').active
  assert.throws(
    () => sourceDragonlingEvolutionPolicy(options),
    /registered.*343/,
  )
  assert.equal(
    sourceDragonlingEvolutionPolicy({
      ...options,
      allowPrivateNativeReview: true,
    }).pairs.length,
    5,
  )
})
