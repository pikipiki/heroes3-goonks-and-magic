import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  needsWholeField,
  restZoom,
} from '../../generated/web/battle-rest-zoom.mjs'
import {
  OPEN_FIELD,
  restPlace,
  SIEGE_FIELD,
} from '../../generated/web/battle-shots.mjs'
import {
  clearBattle,
  openRelief,
  prepareBattle,
  STATE,
} from './relief/battle-relief-fixtures.mts'

import type { BattleReliefView } from '../../src/browser/battle-relief.types.mts'

const LONG_WAIT = 60_000
const WALL = {
  hex: 9,
  x: 400,
  y: 200,
  siegeTarget: true,
  actionLabel: 'Attack',
}

function holdScreen(width: number, height: number): void {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
}

beforeEach(prepareBattle)
afterEach(() => {
  clearBattle()
  vi.unstubAllGlobals()
})

it.each([
  ['a phone held upright', 390, 844, 0.62, 0.42],
  ['a phone on its side', 844, 390, 0.62, 0.42],
  ['a tablet', 820, 1180, 1, 0.6],
])(
  'starts closer to the troops on %s',
  (_name, width, height, usual, close) => {
    holdScreen(width, height)

    expect(restZoom(false)).toBe(usual)
    expect(restZoom(true)).toBe(close)
  },
)

it('needs the whole field to choose a wall or the target of a spell', () => {
  const aiming = { ...STATE, battleCells: [WALL] }

  expect(needsWholeField({ state: STATE, isActing: false })).toBe(false)
  expect(needsWholeField({ state: aiming, isActing: false })).toBe(true)
  expect(needsWholeField({ state: aiming, isActing: true })).toBe(false)
  expect(
    needsWholeField({
      state: { ...STATE, spellTargeting: true },
      isActing: false,
    }),
  ).toBe(true)
  expect(
    needsWholeField({
      state: { ...STATE, creatureSpellTargeting: true },
      isActing: false,
    }),
  ).toBe(true)
})

it('rests on the field, or on the rows where the troops are placed', () => {
  expect(restPlace(false, false)).toEqual(OPEN_FIELD)
  expect(restPlace(true, false)).toEqual(SIEGE_FIELD)
  expect(restPlace(false, true)).toMatchObject({ x: 254, y: 326 })
})

it('shows the troops, the whole field to aim, then the troops again', async () => {
  let moment = 1000

  vi.spyOn(performance, 'now').mockImplementation(() => moment)
  holdScreen(390, 844)

  const { view, relief, ready } = openRelief()
  const state = { ...STATE, canAct: true }

  relief.follow({ ...view, state })

  const { read, onShown } = await ready()

  onShown(true)

  function widthAfter(changes: Partial<BattleReliefView>): number {
    moment += LONG_WAIT
    relief.follow({ ...view, state, ...changes })

    return read()?.sight.width ?? 0
  }

  const near = widthAfter({})
  const aiming = { ...state, battleCells: [WALL] }

  expect(near).toBeCloseTo(520 * 0.62)
  expect(widthAfter({ state: aiming })).toBeCloseTo(520)
  expect(widthAfter({ state: aiming })).toBeCloseTo(520)
  expect(widthAfter({})).toBeCloseTo(near)
})
