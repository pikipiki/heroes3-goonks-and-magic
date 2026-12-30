import { expect, it } from 'vitest'
import { SULFIDE_REGENERATION } from '../../scripts/era-bridge/roster8/sulfide-source.mjs'
import {
  mergeRuntimePolicies,
  validateRuntimePolicy,
} from '../../scripts/era-bridge/runtime-policy.mjs'

it('validates all supported creature runtime policies', () => {
  const creaturePolicy = {
    schemaVersion: 1,
    creatures: {
      'tum-era:eraCreature350': {
        regeneration: { hitPoints: 50, chancePercent: 100 },
        sourceRegeneration: { hitPoints: 100, chancePercent: 100 },
        sourceSplashRangeOne: {},
        rebirth: { chance: 0.5, fraction: 1, guaranteedFraction: 0 },
        meleeRage: {},
        petrification: {},
        allSpellImmunity: {},
        armySpellCost: {},
        spellDamageInversion: {},
        defenseReduction: { percent: 95 },
        physicalDeflection: { modifier: 2, values: Array(11).fill(10) },
        angelicArmyMorale: { supremeArchangel: 'core:archangel' },
        imposedSpells: [{ spell: 'core:prayer', mastery: 3 }],
        dailyResources: {
          resource: 'core:gold',
          amount: 10,
          goldPerCreature: 1,
        },
      },
      'tum-era:redBonesDragon': { vampireDrain: {}, blindness: {} },
      'tum-era:ancestralBehemoth': { deathBlowCRT: {} },
      'tum-era:eraCreature339': {
        experienceRegeneration: {
          chancePercent: 50,
          values: [...SULFIDE_REGENERATION],
        },
      },
      'tum-era:eraCreature273': {
        experienceRegeneration: {
          chancePercent: 50,
          values: Array.from({ length: 11 }, (unused, idx) => idx * 4),
        },
      },
      'tum-era:eraCreature267': {
        experienceRegeneration: {
          chancePercent: 100,
          values: Array.from({ length: 11 }, (unused, idx) => idx * 9),
        },
      },
      'third-upgrades:tumPitMaster': {
        sourceRoundTwoDemons: {
          values: [0, 0, 0, 10, 10, 15, 15, 20, 20, 25, 25],
        },
      },
      'tum-era:eraCreature337': { sourceRangedResistance30: {} },
      'tum-era:eraCreature280': { preemptiveRetaliation: {} },
      'tum-era:eraCreature268': {
        physicalBlock: {
          values: Array.from({ length: 11 }, (unused, idx) =>
            Math.min(25, idx * 5),
          ),
        },
      },
      'tum-era:eraCreature354': { artifactMimic: { artifact: 71 } },
      'tum-era:eraCreature311': { artifactMimic: { artifact: 90 } },
      'tum-era:eraCreature288': { artifactMimic: { artifact: 123 } },
      'tum-era:anyA': { artifactMimic: { artifact: 129 } },
    },
  }

  expect(validateRuntimePolicy(creaturePolicy)).toEqual(creaturePolicy)
})

it('validates all supported artifact runtime policies', () => {
  const artifactPolicy = {
    schemaVersion: 1,
    creatures: {},
    artifacts: {
      'tum-era:artifact197': { elementalFreedom: {} },
      'tum-era:artifact179': { goldenGoose: { countBackpack: true } },
      'tum-era:artifact181': { reflection: { resistanceBonus: 20 } },
      'tum-era:artifact262': {
        massSpells: {
          spells: ['core:resurrection', 'core:animateDead'],
          powerPercent: 30,
        },
      },
      'tum-era:artifact263': {
        massSpells: { spells: ['core:implosion'], powerPercent: 30 },
      },
      'tum-era:artifact261': { exchangeCloak: {} },
      'tum-era:artifact202': {
        dailyConversions: [{ from: 'core:pikeman', to: 'core:halberdier' }],
        openingSummons: [{ creature: 'core:imp', encodedPower: 5 }],
      },
    },
  }

  expect(validateRuntimePolicy(artifactPolicy)).toEqual(artifactPolicy)
})

it('rejects malformed policies, conflicting effects and invalid artifact entries', () => {
  expect(() => validateRuntimePolicy(null)).toThrow(/Invalid native ERA policy/)
  expect(() =>
    validateRuntimePolicy({ schemaVersion: 1, creatures: {}, extra: 1 }),
  ).toThrow(/Invalid native ERA policy/)
  expect(() =>
    validateRuntimePolicy({ schemaVersion: 1, creatures: { bad: {} } }),
  ).toThrow(/Invalid native ERA creature/)
  expect(() =>
    validateRuntimePolicy({
      schemaVersion: 1,
      creatures: { 'core:a': { unknownOp: {} } },
    }),
  ).toThrow(/Unknown native ERA operation/)
  expect(() =>
    validateRuntimePolicy({
      schemaVersion: 1,
      creatures: { 'core:a': { defenseReduction: { percent: 50 } } },
    }),
  ).toThrow(/Invalid native defenseReduction/)
  expect(() =>
    validateRuntimePolicy({
      schemaVersion: 1,
      creatures: { 'core:a': { petrification: {}, blindness: {} } },
    }),
  ).toThrow(/Conflicting ERA post-hit/)
  expect(() =>
    validateRuntimePolicy({ schemaVersion: 1, creatures: {}, artifacts: [] }),
  ).toThrow(/Invalid ERA artifact policies/)

  const badArtifacts = [
    { bad: { exchangeCloak: {} } },
    { 'tum-era:artifact197': { elementalFreedom: { extra: 1 } } },
    { 'tum-era:artifact179': { goldenGoose: { countBackpack: 1 } } },
    { 'tum-era:artifact181': { reflection: { resistanceBonus: 10 } } },
    { 'tum-era:artifact260': { massSpells: { spells: [], powerPercent: 30 } } },
    { 'tum-era:artifact261': { exchangeCloak: { extra: 1 } } },
    { 'tum-era:artifact202': { dailyConversions: [] } },
    { 'tum-era:artifact202': { openingSummons: [] } },
  ]

  for (const artifacts of badArtifacts) {
    expect(() =>
      validateRuntimePolicy({ schemaVersion: 1, creatures: {}, artifacts }),
    ).toThrow(TypeError)
  }
})

it('merges compatible policies and rejects conflicting definitions', () => {
  const first = {
    schemaVersion: 1,
    creatures: {
      'core:a': {
        regeneration: { hitPoints: 10, chancePercent: 50 },
        imposedSpells: [{ spell: 'core:prayer', mastery: 2 }],
      },
    },
    artifacts: { 'tum-era:artifact261': { exchangeCloak: {} } },
  }
  const second = {
    schemaVersion: 1,
    creatures: {
      'core:a': {
        regeneration: { chancePercent: 50, hitPoints: 10 },
        imposedSpells: [{ mastery: 2, spell: 'core:prayer' }],
      },
    },
  }
  const merged = mergeRuntimePolicies([first, second])

  if (merged.creatures['core:a'] === undefined) {
    throw new Error('Expected fixture value')
  }

  if (merged.creatures['core:a'].regeneration === undefined) {
    throw new Error('Expected fixture value')
  }

  expect(merged.creatures['core:a'].regeneration.hitPoints).toBe(10)

  if (merged.artifacts === undefined) {
    throw new Error('Expected fixture value')
  }

  expect(merged.artifacts['tum-era:artifact261']).toEqual({ exchangeCloak: {} })

  expect(() =>
    mergeRuntimePolicies([
      first,
      {
        schemaVersion: 1,
        creatures: {
          'core:a': { regeneration: { hitPoints: 20, chancePercent: 50 } },
        },
      },
    ]),
  ).toThrow(/Conflicting ERA policies/)
})
