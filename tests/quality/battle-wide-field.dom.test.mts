import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { paintBattleMarks } from '../../generated/web/battle-marks.mjs'
import { isWideFieldShown } from '../../generated/web/battle-wide-shown.mjs'
import { announceState } from '../../generated/web/engine/engine-state.mjs'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { scenePoint } from '../../generated/web/mobile-layout.mjs'
import { paintEnemyLosses } from '../../generated/web/ui/battle-losses.mjs'
import { wideField } from '../../generated/web/shown-wide-field.mjs'
import { required } from '../../src/browser/required-value.mts'
import { signalWindow } from './browser-signal-fixtures.mts'
import { setElementSize } from './mobile-fixtures.mts'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type { BattleMarksView } from '../../src/browser/battle-marks.mts'
import type { BattlePoint } from '../../src/browser/battle-state.mts'

const battle = vi.hoisted(() => ({
  paintWideBattle: vi.fn(),
  wantsReliefBattle: vi.fn(() => true),
}))

vi.mock('../../generated/web/battle-vertical.mjs', () => battle)

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

const WHOLE = { x: 0, y: 0, w: 800, h: 555, scale: 0.7, dx: 0, dy: 0 }
const CELL = { x: 410.4, y: 299.6 }
const UNIT = { stackId: 2, x: 700, y: 154 }
const SIDEWAYS = { width: 844, height: 390 }
const UPRIGHT = { width: 390, height: 844 }

function pickUnit({ x: across }: BattlePoint) {
  return across > 500 ? UNIT : undefined
}

function findCell(): BattlePoint {
  return CELL
}

const GEOMETRY = { pick: pickUnit, unproject: findCell }

function turnPhone({ width, height }: typeof SIDEWAYS): void {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  signalWindow('resize')
}

function openEngine() {
  const widen = vi.fn()
  const order = vi.fn()

  vi.stubGlobal('Module', { _vcmiWideBattle: widen, _vcmiMobileCommand: order })

  return { widen, order }
}

beforeEach(() => {
  battle.paintWideBattle.mockReturnValue(GEOMETRY)
  battle.wantsReliefBattle.mockReturnValue(true)
})

afterEach(() => {
  wideField.leave()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function openPen({ width, height } = { width: 561, height: 390 }) {
  const canvas = document.createElement('canvas')
  const { context, named } = createFakeContext({ canvas })

  setElementSize(canvas, width, height)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

  const brush = required(canvas.getContext('2d'), 'battle pen')

  return { brush, named }
}

function viewWith(layout = WHOLE): BattleMarksView {
  return {
    state: {},
    effective: {},
    layout,
    selected: null,
    moving: false,
    tracking: {},
  }
}

it('gives the marks to the 3D field and asks the engine for its pictures', () => {
  const { widen, order } = openEngine()
  const { brush, named } = openPen()

  paintBattleMarks(brush, viewWith())
  paintBattleMarks(brush, viewWith({ ...WHOLE, w: 400 }))

  const views = battle.paintWideBattle.mock.calls.map(
    (call): unknown => call[2],
  )

  expect(widen.mock.calls).toEqual([[1]])
  expect(order.mock.calls[0]?.slice(0, 2)).toEqual([
    orderCodes.setVerticalBattle,
    1,
  ])
  expect(views).toMatchObject([{ isClose: false }, { isClose: true }])
  expect(named('stroke')).toHaveLength(0)
  expect(paintEnemyLosses(brush, {}, WHOLE)).toEqual([])
})

it('finds the troop or the cell under the finger', () => {
  openEngine()

  const { brush } = openPen()

  expect(wideField.paint(brush, viewWith())).toBe(true)
  expect(scenePoint(540, 100, WHOLE)).toEqual({ x: 700, y: 154 })
  expect(scenePoint(20, 100, WHOLE)).toEqual({ x: 410, y: 300 })

  battle.paintWideBattle.mockReturnValue(undefined)
  wideField.paint(brush, viewWith())

  expect(scenePoint(70, 70, WHOLE)).toEqual({ x: 100, y: 100 })
})

it('leaves when the phone turns or the battle ends', () => {
  const { widen } = openEngine()
  const { brush } = openPen()

  wideField.paint(brush, viewWith())
  turnPhone(SIDEWAYS)
  announceState(window, { mode: 'battle' })

  expect(isWideFieldShown()).toBe(true)

  turnPhone(UPRIGHT)

  expect(isWideFieldShown()).toBe(false)

  wideField.paint(brush, viewWith())
  announceState(window, { mode: 'map' })

  expect(widen.mock.calls).toEqual([[1], [0], [1], [0]])
})

it('keeps the usual field upright, without 3D or with an older engine', () => {
  const { widen } = openEngine()
  const { brush } = openPen(UPRIGHT)

  expect(wideField.paint(brush, viewWith())).toBe(false)

  const { brush: sideways } = openPen()

  battle.wantsReliefBattle.mockReturnValue(false)

  expect(wideField.paint(sideways, viewWith())).toBe(false)

  battle.wantsReliefBattle.mockReturnValue(true)
  vi.stubGlobal('Module', {})

  expect(wideField.paint(sideways, viewWith())).toBe(false)
  expect(widen).not.toHaveBeenCalled()
})

it('shows the usual field when the 3D takes too long', () => {
  vi.useFakeTimers()
  openEngine()
  battle.paintWideBattle.mockReturnValue(undefined)

  const { brush } = openPen()

  expect(wideField.paint(brush, viewWith())).toBe(true)

  vi.advanceTimersByTime(3100)
  wideField.paint(brush, viewWith())

  expect(wideField.paint(brush, viewWith())).toBe(false)
  expect(isWideFieldShown()).toBe(false)
})
