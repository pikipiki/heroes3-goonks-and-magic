import { expect, it } from 'vitest'
import {
  SOURCE_SULFIDE_CONTRACT,
  SULFIDE_REGENERATION,
  reviewedSulfide,
} from '../../scripts/era-bridge/roster8/sulfide-source.mjs'
import {
  compileDailyResourceService,
  compileImposedSpellsService,
  compileRebirthService,
  compileRegenerationService,
} from '../../scripts/era-bridge/runtime-policy.mjs'

function sulfideConfigText(): string {
  return [
    'ResGen_Type=3',
    'ResGen_Amount=1',
    'Flags=-2147483493',
    'Level=6',
    'Spell effect=8',
    'Attack effect=4',
    'Resistance effect=15',
    'Fearless=1',
    'Sktransformer=68',
    'Poison=100',
    'Aging=100',
    'Paralyze=100',
    'ParalyzeChance=3',
    'isHellHydra=1',
  ].join('\n')
}

it('validates reviewed sulfide source contracts and rejects altered configs', () => {
  const result = reviewedSulfide(sulfideConfigText(), {
    sourceId: 339,
    contract: SOURCE_SULFIDE_CONTRACT,
    resolveSpell: (num: number) => `core:spell${num}`,
  })

  expect(result.featurePolicy.creature).toBe('tum-era:eraCreature339')
  expect(result.source.regeneration.values).toEqual([...SULFIDE_REGENERATION])

  expect(() => reviewedSulfide(sulfideConfigText())).toThrow(
    /contract required/,
  )
  expect(() =>
    reviewedSulfide('ResGen_Type=3', {
      sourceId: 339,
      contract: SOURCE_SULFIDE_CONTRACT,
    }),
  ).toThrow(/Unreviewed source339/)
  expect(() =>
    reviewedSulfide(sulfideConfigText().replace('Level=6', 'Level=7'), {
      sourceId: 339,
      contract: SOURCE_SULFIDE_CONTRACT,
    }),
  ).toThrow(/Unreviewed source339/)
  expect(() =>
    reviewedSulfide(sulfideConfigText(), {
      sourceId: 339,
      contract: SOURCE_SULFIDE_CONTRACT,
      resolveSpell: () => 'invalid',
    }),
  ).toThrow(/Unresolved Toxic15/)
})

it('compiles regeneration and rebirth runtime services', () => {
  const regen = compileRegenerationService(
    'RegenerationHitPoints=50\nRegenerationChance=100\nLevel=5\n',
    { source: 'r.cfg', target: 'core:troll' },
  )

  expect(regen.policy.creatures['core:troll'].regeneration.hitPoints).toBe(50)
  expect(() => compileRegenerationService('')).toThrow(/qualified VCMI/)
  expect(() =>
    compileRegenerationService('bad line', { target: 'core:troll' }),
  ).toThrow()
  expect(() =>
    compileRegenerationService('RegenerationHitPoints=10', {
      target: 'core:troll',
    }),
  ).toThrow()
  expect(() =>
    compileRegenerationService(
      'RegenerationHitPoints=1000000001\nRegenerationChance=10',
      { target: 'core:troll' },
    ),
  ).toThrow()

  const rebirth = compileRebirthService(
    'rebirth chance=0.2\nrebirth fraction=0.5\nrebirth sure=0\nLevel=6\n',
    { target: 'core:phoenix' },
  )

  expect(rebirth.policy.creatures['core:phoenix'].rebirth.chance).toBe(0.2)
  expect(() => compileRebirthService('bad line')).toThrow()
  expect(() =>
    compileRebirthService('rebirth chance=0.2', { target: 'core:phoenix' }),
  ).toThrow(/missing rebirth fraction/)
})

it('compiles imposed spells and daily resource runtime services', () => {
  const imposed = compileImposedSpellsService(
    'ImposedSpell1Number=0\nImposedSpell1Level=1\nImposedSpell2Number=48\nImposedSpell2Level=3\n',
    {
      target: 'core:angel',
      resolveSpell: (num: number) => (num === 48 ? 'core:prayer' : undefined),
    },
  )

  expect(imposed.policy.creatures['core:angel'].imposedSpells).toEqual([
    { spell: 'core:prayer', mastery: 3 },
  ])
  expect(() => compileImposedSpellsService('bad line')).toThrow()
  expect(() =>
    compileImposedSpellsService('ImposedSpell1Number=48', {
      target: 'core:angel',
    }),
  ).toThrow(/incomplete imposed spell/)
  expect(() =>
    compileImposedSpellsService(
      'ImposedSpell1Number=128\nImposedSpell1Level=1',
      {
        target: 'core:angel',
      },
    ),
  ).toThrow(/signed byte/)

  const daily = compileDailyResourceService(
    'ResGen_Type=6\nResGen_Amount=500\nResGen_Tax=10\nLevel=7\n',
    { target: 'core:dragon', resolveResource: () => 'core:gold' },
  )

  expect(daily.policy.creatures['core:dragon'].dailyResources.amount).toBe(500)

  const dailyDefaults = compileDailyResourceService('ResGen_Type=6\n', {
    target: 'core:dragon',
    resolveResource: () => 'core:gold',
  })

  expect(
    dailyDefaults.policy.creatures['core:dragon'].dailyResources
      .goldPerCreature,
  ).toBe(0)
  expect(() => compileDailyResourceService('bad line')).toThrow()
  expect(() =>
    compileDailyResourceService('Level=1', { target: 'core:dragon' }),
  ).toThrow(/missing ResGen_Type/)
  expect(() =>
    compileDailyResourceService('ResGen_Type=abc', {
      target: 'core:dragon',
      resolveResource: () => 'core:gold',
    }),
  ).toThrow(/invalid ResGen_Type/)
  expect(() =>
    compileDailyResourceService('ResGen_Type=9', {
      target: 'core:dragon',
      resolveResource: () => 'core:gold',
    }),
  ).toThrow(/invalid ResGen_Type/)
  expect(() =>
    compileDailyResourceService('ResGen_Type=6\nResGen_Amount=1000000001\n', {
      target: 'core:dragon',
      resolveResource: () => 'core:gold',
    }),
  ).toThrow(/invalid ResGen_Amount/)
})
