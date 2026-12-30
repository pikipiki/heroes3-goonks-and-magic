import { expect, it } from 'vitest'
import {
  BankCompilationError,
  compileTumBank,
  parseTumBanks,
} from '../../scripts/era-bridge/banks.mjs'

import type { BankOptions } from '../../scripts/era-bridge/banks.mjs'

function baseOptions(overrides: BankOptions = {}): BankOptions {
  return {
    objectId: 'testBank',
    nativeTemplates: { main: { animation: 'BANK.DEF', mask: ['VB', 'BA'] } },
    guardsLayout: 'creatureBankNarrow',
    resolveCreature: (num: number) => (num >= 0 ? `core:c${num}` : undefined),
    resolveArtifact: (num: number) => `core:art${num}`,
    resolveResource: (num: number) => (num === 7 ? 'wog:mithril' : undefined),
    ...overrides,
  }
}

function baseState(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    chance: 100,
    guardians: {
      type: [1, 2, 3, 4, -1, -1, -1],
      count: [5, 5, 5, 5, 0, 0, 0],
    },
    resources: [0, 0, 0, 0, 0, 0, 500],
    creatureRewardType: -1,
    creatureRewardCount: 0,
    ...overrides,
  }
}

it('parses TUM bank JSON with source locations and rejects invalid or duplicate keys', () => {
  const parsed = parseTumBanks(
    '{\n  "a/b~c": [1, "x\\"y", true, null],\n  "n": 2\n}',
    { source: 'banks.json' },
  )

  if (typeof parsed.document !== 'object' || parsed.document === null) {
    throw new Error('Missing bank document')
  }

  if (
    !('n' in parsed.document) ||
    parsed.locations['/a~1b~0c/1'] === undefined
  ) {
    throw new Error('Missing bank field or source location')
  }

  expect(parsed.document.n).toBe(2)
  expect(parsed.locations['/a~1b~0c/1'].line).toBe(2)
  expect(parseTumBanks('123').document).toBe(123)

  const padded = parseTumBanks(' \t\n { "states" : [\n  7 \n ] } \r\n')

  expect(padded.document).toEqual({ states: [7] })
  expect(padded.locations['/states/0']).toMatchObject({ line: 3, column: 3 })

  const fromNoSource = compileTumBank(
    { document: { name: 'NoSrc', states: [baseState()] }, locations: {} },
    baseOptions(),
  )

  expect(fromNoSource.report.source).toBe('<TUM_CreatureBanks.json>')

  expect(() => parseTumBanks(123)).toThrow(TypeError)
  expect(() => parseTumBanks('{bad')).toThrow(BankCompilationError)
  expect(() => parseTumBanks('{"a": 1, "a": 2}')).toThrow(BankCompilationError)
})

it('compiles full bank definitions with pointer, sounds, RMG, rewards, spells and customDef', () => {
  const doc = parseTumBanks(
    JSON.stringify({
      'root/a~b': {
        name: 'Vault',
        properties: ['BASE.DEF 1 2'],
        density: 10,
        value: 2000,
        enabled: true,
        sound: { enter: 'ENTER.WAV', loop: null },
        text: { visit: 'Guard message' },
        states: [
          baseState({
            chance: 40,
            morale: 5,
            spellPoints: 1200,
            upgrade: 50,
            customDef: 'ALT.DEF',
            resources: [10, 0, 0, 0, 0, 0, 0, 3],
            creatureRewardType: 5,
            creatureRewardCount: 2,
            spells: [{ id: 10 }],
            artifactTypeCounts: [1, 0, 0, 0],
            artifactIds: [12],
          }),
          baseState({
            chance: 60,
            morale: 0,
            upgrade: 0,
            guardians: {
              type: [1, -1, 0, 0, 0, 0, 0],
              count: [5, -1, 0, 0, 0, 0, 0],
            },
            resources: [0, 0, 0, 0, 0, 0, 0],
          }),
        ],
      },
    }),
  )

  const compiled = compileTumBank(
    doc,
    baseOptions({
      pointer: '/root~1a~0b',
      nativeRmg: { value: 1000, rarity: 5, mapLimit: 2, zoneLimit: 1 },
      extraRewardsMode: 'era-original',
      upgradeMode: 'era-first-occupied-slot',
      resolveEraUpgrade: () => ({
        kind: 'upgrade',
        eraId: 2,
        evidence: 'ref',
      }),
      resolveNativeUpgrades: () => ['core:c2'],
      spellMode: 'era-single-filter',
      resolveSpell: () => 'core:bolt',
      emptyGuardMode: 'era-sentinel',
      resolveNullSound: () => ({ mode: 'silence', evidence: 'ref' }),
      appearanceMode: 'native-state-hook',
      resolveAnimation: (name: string) => `anim/${name}`,
    }),
  )
  const bankDef = compiled.definition['core:creatureBank'].types.testBank

  if (bankDef === undefined || bankDef.rewards[0].bonuses === undefined) {
    throw new Error('Missing bank bonus')
  }

  expect(bankDef.sounds).toEqual({ visit: ['ENTER.WAV'], ambient: [] })
  expect(bankDef.rewards).toHaveLength(2)
  expect(bankDef.rewards[0].bonuses[0].val).toBe(3)
  expect(bankDef.rewards[0].manaPoints).toBe(999)
  expect(bankDef.rewards[0].guards[0].upgradeChance).toBe(50)
  expect(bankDef.rewards[0].resources).toEqual([
    { type: 'core:wood', amount: 10 },
    { type: 'wog:mithril', amount: 3 },
  ])
  expect(bankDef.rewards[0].artifacts).toEqual([
    { class: 'TREASURE' },
    'core:art12',
  ])
})

it('supports relative weights, era-fourth-state-remainder, disabled upgrades and sparse slots', () => {
  const rel = compileTumBank(
    JSON.stringify({
      name: 'Relative',
      enabled: false,
      sound: { enter: null },
      states: [
        baseState({
          chance: 1,
          upgrade: 0,
          guardians: {
            type: [-1, 1, -1, 2, -1, -1, -1],
            count: [0, 5, 0, 3, 0, 0, 0],
          },
        }),
        baseState({
          chance: 3,
          guardians: {
            type: [-1, 1, -1, 2, -1, -1, -1],
            count: [0, 5, 0, 3, 0, 0, 0],
          },
        }),
      ],
    }),
    baseOptions({
      sourcePlacement: 'scripted-object',
      chanceMode: 'relative',
      guardSlotsMode: 'native-original-slots',
      disabledUpgradeEvidence: 'proven zero',
      resolveNullSound: () => ({ mode: 'inherit', evidence: 'ref' }),
    }),
  )
  const relDef = rel.definition['core:creatureBank'].types.testBank

  if (relDef === undefined || relDef.rewards[1] === undefined) {
    throw new Error('Missing relative rewards')
  }

  expect(relDef.eraBankGuardSlots).toEqual([1, 3])
  expect(relDef.rewards[0].appearChance).toEqual({ min: 0, max: 25 })
  expect(relDef.rewards[1].appearChance).toEqual({ min: 25, max: 100 })

  const rem = compileTumBank(
    {
      name: 'FourStates',
      states: [
        baseState({ chance: 30, upgrade: 10 }),
        baseState({ chance: 30 }),
        baseState({ chance: 30 }),
        baseState({ chance: 99 }),
      ],
    },
    baseOptions({
      chanceMode: 'era-fourth-state-remainder',
      upgradeMode: 'era-first-occupied-slot',
      resolveEraUpgrade: () => ({ kind: 'none', evidence: 'no-upg' }),
      resolveNativeUpgrades: () => [],
    }),
  )

  expect(rem.report.effectiveWeights).toEqual([30, 30, 30, 10])
})
