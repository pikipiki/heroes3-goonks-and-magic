import { afterEach, expect, it, vi } from 'vitest'

import { required } from '../../src/browser/required-value.mts'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type {
  BattlePoint,
  BattleUnit,
} from '../../src/browser/battle-state.mts'
import type * as Labels from '../../src/browser/ui/battle-wound-labels.mts'
import type * as Wounds from '../../src/browser/battle-wounds.mts'
import type { ShownWound } from '../../src/browser/battle-wounds.types.mts'

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

const { paintWounds } = await vi.importActual<typeof Labels>(
  '../../generated/web/ui/battle-wound-labels.mjs',
)
const { createBattleWounds } = await vi.importActual<typeof Wounds>(
  '../../generated/web/battle-wounds.mjs',
)

const GRIFFINS: BattleUnit = {
  stackId: 3,
  x: 200,
  y: 300,
  count: 9,
  currentHealth: 25,
  maximumHealth: 25,
}
const ANGELS: BattleUnit = {
  stackId: 4,
  x: 500,
  y: 100,
  count: 2,
  currentHealth: 200,
  maximumHealth: 200,
}

afterEach(() => {
  vi.restoreAllMocks()
})

function samePoint(point: BattlePoint): BattlePoint {
  return point
}

function followFrom(units: readonly BattleUnit[]) {
  const wounds = createBattleWounds()

  wounds.follow({ battleUnits: [...units] }, 0)

  function strike(moment: number, ...left: readonly BattleUnit[]) {
    return wounds.follow({ battleUnits: [...left] }, moment)
  }

  return { wounds, strike }
}

function labelsOf(wounds: readonly ShownWound[]) {
  const { context, named } = createFakeContext()
  const canvas = document.createElement('canvas')

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

  const brush = required(canvas.getContext('2d'), 'battle pen')
  const area = { left: 180, right: 220, top: 210, bottom: 300 }

  paintWounds(brush, wounds, {
    units: [{ unit: GRIFFINS, ...area }],
    project: samePoint,
    scale: 1,
    width: 390,
  })

  return named('fillText')
}

it('says how many creatures a troop loses', () => {
  const { strike } = followFrom([GRIFFINS, ANGELS])
  const wounds = strike(10, { ...GRIFFINS, count: 6, currentHealth: 5 }, ANGELS)

  expect(wounds).toMatchObject([{ stackId: 3, lost: 3, damage: 95, share: 0 }])
  expect(labelsOf(wounds)).toEqual([['−3', 200, 210]])
})

it('says the health lost when no creature dies', () => {
  const { strike } = followFrom([ANGELS])
  const wounds = strike(10, { ...ANGELS, currentHealth: 188 })

  expect(wounds).toMatchObject([{ lost: 0, damage: 12 }])
  expect(labelsOf(wounds)).toEqual([['−12 HP', 350, 38]])
})

it('counts a troop that leaves the field as lost', () => {
  const { strike } = followFrom([GRIFFINS, ANGELS])
  const gone = strike(10, ANGELS)
  const fallen = strike(20, { ...ANGELS, count: 0, currentHealth: 0 })

  expect(gone).toMatchObject([{ stackId: 3, lost: 9 }])
  expect(fallen).toMatchObject([{ stackId: 3 }, { stackId: 4, lost: 2 }])
})

it('says nothing of a healed, raised or changed troop', () => {
  const hurt = { ...GRIFFINS, count: 6, currentHealth: 5 }
  const { strike } = followFrom([hurt, ANGELS])
  const sheep = { ...ANGELS, currentHealth: 9, maximumHealth: 9 }

  expect(strike(10, GRIFFINS, sheep)).toEqual([])
})

it('stacks two strikes on the same troop, then lets them fade', () => {
  const { strike } = followFrom([GRIFFINS])
  const once = { ...GRIFFINS, count: 8 }
  const twice = { ...GRIFFINS, count: 7 }

  strike(0, once)

  const both = strike(850, twice)

  expect(both.map(({ share }) => share)).toEqual([0.5, 0])
  expect(labelsOf(both)).toEqual([
    ['−1', 200, 188],
    ['−1', 200, 180],
  ])
  expect(strike(1700, twice)).toHaveLength(1)
  expect(strike(2550, twice)).toEqual([])
})

it('starts each battle afresh', () => {
  const { wounds, strike } = followFrom([GRIFFINS])

  strike(10, { ...GRIFFINS, count: 1 })
  wounds.forget()

  expect(strike(20, { ...GRIFFINS, count: 1 })).toEqual([])
  expect(wounds.follow({}, 30)).toHaveLength(1)
})

it('leaves aside a troop the engine has not numbered', () => {
  const { strike } = followFrom([{ x: 1, y: 1 }])

  expect(strike(10, { stackId: 8, x: 1, y: 1 })).toEqual([])
  expect(strike(20)).toEqual([])
})
