import { expect, it } from 'vitest'
import {
  compileEraBankGuardSlots,
  resolveEraBankGuardLayout,
} from '../../scripts/era-bridge/objects/bank-guard-slots.mjs'

import type {
  BankLayouts,
  GuardState,
} from '../../scripts/era-bridge/objects/bank-guard-slots.mjs'

function makeLayouts(): BankLayouts {
  return {
    creatureBankNarrow: {
      attackerUnits: [1, 2, 3, 4, 5, 6, 7],
      defenderUnits: [10, 20, 30, 40, 50, 60, 70],
    },
    creatureBankWide: {
      attackerUnits: [1, 2, 3, 4, 5, 6, 7],
      defenderUnits: [11, 21, 31, 41, 51, 61, 71],
    },
  }
}

it('compiles sparse ERA bank guard slots and rejects invalid or inconsistent patterns', () => {
  expect(() => compileEraBankGuardSlots({}, { mode: 'bad' })).toThrow(/Unknown/)
  expect(compileEraBankGuardSlots({})).toBeUndefined()
  expect(
    compileEraBankGuardSlots({
      states: [{ guardians: { type: [1], count: [1] } }],
    }),
  ).toBeUndefined()
  expect(
    compileEraBankGuardSlots({
      states: [
        {
          guardians: {
            type: [1, 2, -1, -1, -1, -1, -1],
            count: [5, 5, 0, 0, 0, 0, 0],
          },
        },
      ],
    }),
  ).toBeUndefined()

  const sparse: { states: [GuardState] } = {
    states: [
      {
        guardians: {
          type: [-1, 1, -1, 2, -1, -1, -1],
          count: [0, 5, 0, 3, 0, 0, 0],
        },
      },
    ],
  }

  expect(() => compileEraBankGuardSlots(sparse)).toThrow(
    /UNSUPPORTED_GUARD_SLOTS|require/,
  )
  expect(
    compileEraBankGuardSlots(sparse, { mode: 'native-original-slots' }),
  ).toEqual([1, 3])
  expect(() =>
    compileEraBankGuardSlots(
      {
        states: [
          sparse.states[0],
          {
            guardians: {
              type: [-1, -1, 1, -1, -1, -1, -1],
              count: [0, 0, 5, 0, 0, 0, 0],
            },
          },
        ],
      },
      { mode: 'native-original-slots' },
    ),
  ).toThrow(/differs by state/)
})

it('resolves ERA bank guard layouts for custom placement, narrow and mixed guards', () => {
  const layouts = makeLayouts()

  expect(
    resolveEraBankGuardLayout(
      10,
      { troopPlacement: { isBank: false, attackers: [], defenders: [] } },
      { layouts },
    ),
  ).toBeUndefined()

  const custom = resolveEraBankGuardLayout(
    10,
    {
      troopPlacement: {
        isBank: true,
        attackers: [1, 2, 3, 4, 5, 6, 7],
        defenders: [18, 19, 20, 21, 22, 23, 24],
      },
    },
    { layouts },
  )

  if (typeof custom !== 'object' || !('baseLayout' in custom)) {
    throw new Error('Missing custom guard layout')
  }

  expect(custom.layoutId).toBe('eraBank10OriginalLayout')

  const bank = {
    states: [
      {
        guardians: {
          type: [1, 2, -1, -1, -1, -1, -1],
          count: [5, 3, 0, 0, 0, 0, 0],
        },
      },
    ],
  }

  expect(
    resolveEraBankGuardLayout(10, bank, {
      resolveCreature: () => undefined,
      byNative: new Map(),
      layouts,
    }),
  ).toBe('creatureBankNarrow')
  expect(() =>
    resolveEraBankGuardLayout(10, bank, {
      resolveCreature: (num: number): string => `core:c${num}`,
      byNative: new Map(),
      layouts,
    }),
  ).toThrow(/metadata is absent/)
  expect(
    resolveEraBankGuardLayout(10, bank, {
      resolveCreature: (num: number): string => `core:c${num}`,
      byNative: new Map([
        ['core:c1', { doubleWide: false }],
        ['core:c2', { doubleWide: false }],
      ]),
      layouts,
    }),
  ).toBe('creatureBankNarrow')

  const mixed = resolveEraBankGuardLayout(10, bank, {
    resolveCreature: (num: number): string => `core:c${num}`,
    byNative: new Map([
      ['core:c1', { doubleWide: true }],
      ['core:c2', { doubleWide: false }],
    ]),
    layouts,
  })

  if (typeof mixed !== 'object' || !('layout' in mixed)) {
    throw new Error('Missing mixed guard layout')
  }

  expect(mixed.layoutId).toBe('eraBank10MixedLayout')
  expect(mixed.layout.defenderUnits[0]).toBe(11)
})

it('returns undefined when state layouts conflict across double-wide and narrow guards', () => {
  const layouts = makeLayouts()
  const conflict = {
    states: [
      {
        guardians: {
          type: [1, 2, -1, -1, -1, -1, -1],
          count: [5, 3, 0, 0, 0, 0, 0],
        },
      },
      {
        guardians: {
          type: [2, -1, -1, -1, -1, -1, -1],
          count: [4, 0, 0, 0, 0, 0, 0],
        },
      },
    ],
  }

  expect(
    resolveEraBankGuardLayout(10, conflict, {
      resolveCreature: (num: number): string => `core:c${num}`,
      byNative: new Map([
        ['core:c1', { doubleWide: true }],
        ['core:c2', { doubleWide: false }],
      ]),
      layouts,
    }),
  ).toBeUndefined()
})

it('names the option that a mixed guard layout needs and did not receive', () => {
  const state = {
    guardians: {
      type: Array<number>(7).fill(1),
      count: Array<number>(7).fill(1),
    },
  }

  expect(() => resolveEraBankGuardLayout(10, { states: [] })).toThrow(
    'Missing layouts',
  )
  expect(() =>
    resolveEraBankGuardLayout(
      10,
      { states: [state] },
      { layouts: makeLayouts() },
    ),
  ).toThrow('Missing resolveCreature')
})
