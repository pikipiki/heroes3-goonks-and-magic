import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { required } from '../../src/browser/required-value.mts'
import {
  paintVerticalBattle,
  paintWideBattle,
  resetVerticalBattle,
  wantsReliefBattle,
} from '../../web/battle-vertical.mjs'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type { BattleRelief } from '../../src/browser/battle-relief.types.mts'
import type { PreparedAction } from '../../src/browser/battle-action-paint.mts'
import type { BattlePoint } from '../../src/browser/battle-state.mts'
import type { VerticalGeometry } from '../../src/browser/battle-vertical.mts'

const relief = vi.hoisted(() => ({
  follow: vi.fn<BattleRelief['follow']>(),
  warm: vi.fn(),
  isWanted: vi.fn(() => true),
}))

vi.mock('../../generated/web/battle-relief.mjs', () => ({
  createBattleRelief: vi.fn(() => relief),
}))

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

interface PaintedMoment {
  readonly animating?: boolean
  readonly action?: PreparedAction
}

declare const HTMLCanvasElement: CanvasElementDouble

const UNITS = [
  { stackId: 1, x: 100, y: 200, count: 12, occupied: [5] },
  { stackId: 2, x: 400, y: 300, enemy: true, count: 7, occupied: [8] },
]
const AREA = { isHidden: false, left: 20, right: 60, top: 100, bottom: 180 }

function halve({ x: across, y: down }: BattlePoint): BattlePoint {
  const halfAcross = across / 2
  const halfDown = down / 2

  return { x: halfAcross, y: halfDown }
}

function readDensity(): object {
  return { a: 2, d: 2 }
}

const PLACEMENT = {
  scale: 0.5,
  left: 0,
  top: 0,
  project: halve,
  unproject: halve,
  areas: [
    { name: '1', ...AREA },
    { name: '2', ...AREA, left: 400, right: 440 },
    { name: '9', ...AREA },
  ],
}

function shownCounts(
  named: (name: string) => readonly (readonly unknown[])[],
): readonly unknown[] {
  return named('fillText').map(([label]) => label)
}

beforeEach(() => {
  const { context } = createFakeContext()

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  resetVerticalBattle()
})

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

const ATTACK: PreparedAction = {
  actor: UNITS[0] ?? null,
  targets: UNITS.slice(1),
}

function openField() {
  const canvas = document.createElement('canvas')
  const { context, named } = createFakeContext({
    canvas,
    getTransform: readDensity,
  })
  const ground = document.createElement('canvas')

  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(context)

  const brush = required(canvas.getContext('2d'), 'battle pen')
  const bounds = UNITS.map(({ stackId, x: along, y: away }) => ({
    stackId,
    x: along - 20,
    y: away - 60,
    w: 40,
    h: 60,
    renderX: along,
    renderY: away,
  }))
  const tiles = new Map([
    [1, 0],
    [2, 1],
  ])

  return { brush, named, ground, bounds, tiles }
}

function paint({ animating = false, action }: PaintedMoment = {}) {
  const { brush, named, ground, bounds, tiles } = openField()
  const state = { battleUnits: UNITS, activeStack: 1, animating }
  const geometry: VerticalGeometry | null = paintVerticalBattle(
    brush,
    390,
    656,
    state,
    null,
    { ground },
    ground,
    tiles,
    bounds,
    action,
  )

  return { geometry, named }
}

it('prepares the 3D field for each battle', () => {
  expect(relief.warm).toHaveBeenCalledOnce()
})

it('keeps the previous picture while the 3D opens', () => {
  relief.follow.mockReturnValue({ view: 'loading' })

  const { geometry, named } = paint()

  expect(named('clearRect')).toHaveLength(0)
  expect(named('fillRect')).toHaveLength(0)
  expect(geometry?.units).toEqual([])
  expect(geometry?.pick({ x: 40, y: 150 })).toBeUndefined()
})

it('leaves the field to the 3D and keeps the counters and the touch', () => {
  relief.follow.mockReturnValue({ view: 'relief', placement: PLACEMENT })

  const { geometry, named } = paint()

  expect(named('clearRect')).toEqual([[0, 0, 390, 656]])
  expect(named('drawImage')).toHaveLength(0)
  expect(shownCounts(named)).toEqual(['12'])
  expect(geometry?.units.map(({ unit }) => unit.stackId)).toEqual([1])
  expect(geometry?.pick({ x: 40, y: 150 })).toMatchObject({ x: 100, y: 200 })
})

it('names the fighting troops to the 3D', () => {
  relief.follow.mockReturnValue({ view: 'flat' })

  const { named } = paint({ animating: true })
  const [view] = relief.follow.mock.calls[0] ?? []

  expect(view).toMatchObject({ isActing: false, fighting: [1, undefined] })
  expect(named('drawImage').length).toBeGreaterThan(0)
})

it('keeps the attacker and its target in sight', () => {
  relief.follow.mockReturnValue({ view: 'flat' })

  paint({ animating: true, action: ATTACK })

  const [view] = relief.follow.mock.calls[0] ?? []

  expect(view).toMatchObject({ fighting: [1, 1, 2] })
})

function paintSideways(hasPictures = true) {
  const { brush, named, ground, bounds, tiles } = openField()
  const planes = hasPictures ? { ground } : undefined
  const pictures = { planes, atlas: ground, cells: tiles, bounds }
  const geometry: VerticalGeometry | undefined = paintWideBattle(
    brush,
    { width: 561, height: 390 },
    {
      state: { battleUnits: UNITS, activeStack: 1 },
      selected: null,
      pictures,
      tracking: undefined,
      isClose: true,
    },
  )

  return { geometry, named }
}

it('paints only the counters over a field held sideways', () => {
  relief.follow.mockReturnValue({ view: 'relief', placement: PLACEMENT })

  const { geometry, named } = paintSideways()
  const [view] = relief.follow.mock.calls[0] ?? []

  expect(wantsReliefBattle()).toBe(true)
  expect(view).toMatchObject({ isWide: true, isClose: true, width: 561 })
  expect(shownCounts(named)).toEqual(['12', '7'])
  expect(geometry?.pick({ x: 40, y: 150 })).toMatchObject({ x: 100, y: 200 })
})

it('waits on an empty field held sideways', () => {
  relief.follow.mockReturnValue({ view: 'loading' })

  const { geometry, named } = paintSideways()

  expect(geometry).toBeUndefined()
  expect(named('clearRect')).toHaveLength(1)
  expect(paintSideways(false).geometry).toBeUndefined()
})

it('takes away the counter of a troop that hides the fight', () => {
  const areas = PLACEMENT.areas.map((area) => ({ ...area, isHidden: true }))

  relief.follow.mockReturnValue({
    view: 'relief',
    placement: { ...PLACEMENT, areas },
  })

  const { geometry, named } = paint({ animating: true, action: ATTACK })

  expect(shownCounts(named)).toEqual([])
  expect(geometry?.units).toEqual([])
})
