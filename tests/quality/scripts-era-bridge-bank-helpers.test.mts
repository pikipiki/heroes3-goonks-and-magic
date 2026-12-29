import { expect, it } from 'vitest'
import {
  compileEraAppearancePolicy,
  compileEraBankRmg,
  compileEraSpellFilters,
  compileEraTroopPlacement,
} from '../../scripts/era-bridge/objects/bank-extras.mjs'

function makeLayouts(): {
  creatureBankNarrow: { attackerUnits: number[]; defenderUnits: number[] }
} {
  return {
    creatureBankNarrow: {
      attackerUnits: [1, 2, 3, 4, 5, 6, 7],
      defenderUnits: [10, 20, 30, 40, 50, 60, 70],
    },
  }
}

it('compiles ERA spell filters for explicit IDs, bitmasks and error guards', () => {
  expect(() => compileEraSpellFilters('bad')).toThrow()
  expect(() => compileEraSpellFilters([{}, {}])).toThrow()
  expect(() => compileEraSpellFilters([{ extra: 1 }])).toThrow()
  expect(compileEraSpellFilters([{ id: -1 }])).toEqual([])
  expect(() => compileEraSpellFilters([{ id: 5 }])).toThrow(/resolver required/)
  expect(
    compileEraSpellFilters([{ id: 5 }], { resolveSpell: () => 'core:haste' }),
  ).toEqual(['core:haste'])
  expect(compileEraSpellFilters([{}])).toEqual([])
  expect(() => compileEraSpellFilters([{ bits: { levels: 2 } }])).toThrow(
    /catalog required/,
  )

  const catalog = [
    { eraId: 75, level: 1, schoolBits: 1, flags: 1, nativeId: 'core:skip' },
    { eraId: 10, level: 1, schoolBits: 1, flags: 1, nativeId: 'core:bolt' },
    { eraId: 11, level: 2, schoolBits: 2, flags: 2, nativeId: 'core:miss' },
  ]

  expect(
    compileEraSpellFilters([{ bits: { levels: 2, schools: 1, flags: 1 } }], {
      spellCatalog: catalog,
    }),
  ).toEqual([{ anyOf: ['core:bolt'] }])
  expect(
    compileEraSpellFilters([{ bits: { flags: 1 } }], { spellCatalog: catalog }),
  ).toEqual([{ anyOf: ['core:bolt'] }])
  expect(() =>
    compileEraSpellFilters([{ bits: { levels: 2, schools: 8 } }], {
      spellCatalog: catalog,
    }),
  ).toThrow(/no mapped candidates/)
  expect(() =>
    compileEraSpellFilters([{ bits: { levels: 2 } }], {
      spellCatalog: [
        { eraId: 10, level: 1, schoolBits: 1, flags: 1, nativeSpecial: true },
      ],
    }),
  ).toThrow(/special-spell/)
  expect(() =>
    compileEraSpellFilters([{ bits: { levels: 2 } }], {
      spellCatalog: [{ eraId: 10, level: 1, schoolBits: 1, flags: 1 }],
    }),
  ).toThrow(/no explicit native identity/)
})

it('compiles troop placement, appearance policy and RMG metadata', () => {
  const baseLayout = makeLayouts().creatureBankNarrow
  const placement = compileEraTroopPlacement(
    {
      isBank: true,
      attackers: ['18', 0, 16, 17, 187, 35, 36],
      defenders: [52, 53, 54, 55, 56, 57, 58],
    },
    { layoutId: 'eraBank1', baseLayout },
  )

  expect(placement.layout.attackerUnits).toEqual([18, 2, 3, 4, 5, 35, 36])
  expect(placement.layout.obstaclesAllowed).toBe(false)

  expect(() =>
    compileEraTroopPlacement(
      { isBank: 'yes', attackers: [], defenders: [] },
      { layoutId: 'x', baseLayout },
    ),
  ).toThrow(/boolean/)
  expect(() =>
    compileEraTroopPlacement({ isBank: true, attackers: [], defenders: [] }),
  ).toThrow(/base layout required/)
  expect(() =>
    compileEraTroopPlacement(
      { isBank: true, attackers: [1], defenders: [1] },
      { layoutId: 'x', baseLayout },
    ),
  ).toThrow(/Seven/)
  expect(() =>
    compileEraTroopPlacement(
      {
        isBank: true,
        attackers: ['bad', 1, 1, 1, 1, 1, 1],
        defenders: [1, 1, 1, 1, 1, 1, 1],
      },
      { layoutId: 'x', baseLayout },
    ),
  ).toThrow(/decimal position/)
  expect(() =>
    compileEraTroopPlacement(
      {
        isBank: false,
        attackers: [1, 2, 3, 4, 5, 6, 7],
        defenders: [18, 19, 20, 21, 22, 23, 24],
      },
      { layoutId: 'x', baseLayout },
    ),
  ).toThrow(/Non-bank/)
})

it('compiles bank appearance policy and RMG metadata', () => {
  const appearance = compileEraAppearancePolicy(
    {
      properties: ['BASE.DEF 1 2'],
      states: [{ chance: 50, customDef: 'ALT.DEF' }, { chance: 50 }],
    },
    { resolveAnimation: (name: unknown) => `anim/${name}` },
  )

  expect(appearance.chances).toEqual([50, 50, 0, 0])
  expect(appearance.animations).toEqual([
    'anim/ALT.DEF',
    'anim/BASE.DEF',
    'anim/BASE.DEF',
    'anim/BASE.DEF',
  ])
  expect(() =>
    compileEraAppearancePolicy({ states: [], properties: [] }),
  ).toThrow()
  expect(() =>
    compileEraAppearancePolicy(
      { properties: ['BASE.DEF'], states: [{ chance: 100, customDef: '' }] },
      { resolveAnimation: (name: unknown) => name },
    ),
  ).toThrow(/customDef/)
  expect(() =>
    compileEraAppearancePolicy({
      properties: ['BASE.DEF'],
      states: [{ chance: 100 }],
    }),
  ).toThrow(/must resolve/)

  expect(
    compileEraBankRmg({ enabled: true, value: 1000, density: 20 }),
  ).toEqual({
    value: 1000,
    rarity: 20,
  })
  expect(() =>
    compileEraBankRmg({ enabled: false, value: 1000, density: 20 }),
  ).toThrow(/Disabled/)
  expect(() =>
    compileEraBankRmg({ enabled: true, value: 0, density: 20 }),
  ).toThrow(/Invalid/)
})
