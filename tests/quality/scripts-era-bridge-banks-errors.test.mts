import { expect, it } from 'vitest'
import {
  BankCompilationError,
  compileTumBank,
} from '../../scripts/era-bridge/banks.mjs'

import type { BankOptions } from '../../scripts/era-bridge/banks.mjs'

function validOptions(overrides: BankOptions = {}): BankOptions {
  return {
    objectId: 'badBank',
    nativeTemplates: { main: { animation: 'A.DEF', mask: ['BA'] } },
    guardsLayout: 'creatureBankNarrow',
    resolveCreature: (num: number) => (num === 1 ? 'core:c1' : undefined),
    resolveArtifact: () => 'core:art1',
    ...overrides,
  }
}

function minimalState(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    chance: 100,
    guardians: {
      type: [1, 1, 1, 1, -1, -1, -1],
      count: [2, 2, 2, 2, 0, 0, 0],
    },
    resources: [0, 0, 0, 0, 0, 0, 100],
    creatureRewardType: -1,
    creatureRewardCount: 0,
    ...overrides,
  }
}

it('rejects bad top-level options, pointers, templates, metadata and sounds', () => {
  expect(() => compileTumBank({}, { pointer: 'no-slash' })).toThrow(TypeError)
  expect(() => compileTumBank({}, { pointer: '/missing/path' })).toThrow(
    BankCompilationError,
  )
  expect(() =>
    compileTumBank(
      { name: '', states: [] },
      {
        objectId: '1bad',
        nativeTemplates: { bad: null, empty: { animation: '', mask: ['X'] } },
        guardsLayout: '',
        extraRewardsMode: 'bad',
        sourcePlacement: 'bad',
        upgradeMode: 'bad',
        chanceMode: 'bad',
      },
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      {
        name: 'BadMeta',
        properties: [123],
        enabled: 'yes',
        sound: { enter: null, loop: '' },
        text: { visit: 5 },
        states: [minimalState({ customDef: '' })],
      },
      validOptions({
        sourcePlacement: 'scripted-object',
        nativeRmg: { value: 1 },
        guardSlotsMode: 'bad',
        appearanceMode: 'native-state-hook',
        resolveNullSound: () => {
          throw new Error('fail')
        },
      }),
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      {
        name: 'Disabled',
        enabled: false,
        sound: { enter: null },
        states: [minimalState()],
      },
      validOptions({ resolveNullSound: () => ({ mode: 'bad' }) }),
    ),
  ).toThrow(BankCompilationError)
})

it('rejects invalid state weights, fallback remainders and non-representable ratios', () => {
  expect(() =>
    compileTumBank(
      {
        name: 'FiveStates',
        states: [
          minimalState({ chance: 101 }),
          minimalState({ chance: 10 }),
          minimalState({ chance: 10 }),
          minimalState({ chance: 10 }),
          minimalState({ chance: 10 }),
        ],
      },
      validOptions({ chanceMode: 'era-fourth-state-remainder' }),
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      { name: 'IncompleteFallback', states: [minimalState({ chance: 50 })] },
      validOptions({ chanceMode: 'era-fourth-state-remainder' }),
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      {
        name: 'ZeroTotal',
        states: [null, minimalState({ chance: 0 })],
      },
      validOptions(),
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      {
        name: 'NonRep',
        states: [minimalState({ chance: 1 }), minimalState({ chance: 2 })],
      },
      validOptions({ chanceMode: 'relative' }),
    ),
  ).toThrow(BankCompilationError)
})

it('rejects invalid guardians, upgrades, resources, creature rewards, spells and artifacts', () => {
  expect(() =>
    compileTumBank(
      {
        name: 'BadState',
        states: [
          minimalState({
            upgrade: 1,
            guardians: { type: [-1, 2], count: [3, 4] },
            resources: [0, 0, 0],
            creatureRewardType: -1,
            creatureRewardCount: 2,
            spells: [{}],
            artifactTypeCounts: [1, 0, 0, 0],
            artifactIds: [1],
          }),
        ],
      },
      validOptions({
        spellMode: 'era-single-filter',
        resolveCreature: undefined,
        resolveArtifact: () => {
          throw new Error('art-err')
        },
      }),
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      {
        name: 'BadUpgradeSplit',
        states: [
          minimalState({
            upgrade: 25,
            guardians: { type: [1], count: [2] },
            resources: [5, 0, 0, 0, 0, 0, 0, 5],
            creatureRewardType: 2,
            creatureRewardCount: 1,
          }),
        ],
      },
      validOptions({
        upgradeMode: 'era-first-occupied-slot',
        resolveResource: () => 'wood',
      }),
    ),
  ).toThrow(BankCompilationError)

  const upgradeCases = [
    {},
    {
      resolveEraUpgrade: () => {
        throw new Error('boom')
      },
      resolveNativeUpgrades: () => [],
    },
    {
      resolveEraUpgrade: () => ({ kind: 'unknown', evidence: 'e' }),
      resolveNativeUpgrades: () => [],
    },
    {
      resolveEraUpgrade: () => ({ kind: 'upgrade', eraId: 1, evidence: 'e' }),
      resolveNativeUpgrades: () => ['core:other'],
    },
  ]

  for (const opts of upgradeCases) {
    expect(() =>
      compileTumBank(
        { name: 'BadUpgrade', states: [minimalState({ upgrade: 50 })] },
        validOptions({ upgradeMode: 'era-first-occupied-slot', ...opts }),
      ),
    ).toThrow(BankCompilationError)
  }
})

it('rejects malformed types, invalid integers, bad arrays, unknown keys and spell errors', () => {
  expect(() =>
    compileTumBank(
      { name: 'BadRoot', states: 'not-array', unknownRoot: 1 },
      validOptions({ nativeTemplates: null, nativeRmg: 'not-object' }),
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      {
        name: 'BadTypes',
        states: [
          minimalState({
            chance: 'bad',
            morale: 'bad',
            spellPoints: 'bad',
            upgrade: 10,
            guardians: null,
            resources: 'not-array',
            creatureRewardCount: 'bad',
            spells: [{ id: 10 }],
            artifactTypeCounts: [1, 2],
            artifactIds: ['bad'],
            extraField: 1,
          }),
          minimalState({
            guardians: { type: [1, 2], count: [1] },
            resources: ['bad', 0, 0, 0, 0, 0, 0, 5],
            creatureRewardType: 999,
            creatureRewardCount: 2,
            spells: [{ id: 10 }],
            artifactTypeCounts: ['bad', 0, 0, 0],
          }),
          minimalState({
            guardians: { type: ['bad'], count: ['bad'] },
            upgrade: 50,
          }),
        ],
      },
      validOptions({
        extraRewardsMode: 'era-original',
        upgradeMode: 'era-first-occupied-slot',
        spellMode: 'era-single-filter',
        resolveResource: () => undefined,
        resolveSpell: () => {
          throw new Error('plain-spell-err')
        },
        resolveEraUpgrade: () => ({
          kind: 'upgrade',
          eraId: 999,
          evidence: 'e',
        }),
        resolveNativeUpgrades: () => ['core:c1'],
      }),
    ),
  ).toThrow(BankCompilationError)

  expect(() =>
    compileTumBank(
      { name: 'UnresolvedUpgrade', states: [minimalState({ upgrade: 50 })] },
      validOptions({
        upgradeMode: 'era-first-occupied-slot',
        resolveEraUpgrade: () => ({
          kind: 'upgrade',
          eraId: 999,
          evidence: 'e',
        }),
        resolveNativeUpgrades: () => ['core:c1'],
      }),
    ),
  ).toThrow(BankCompilationError)
})
