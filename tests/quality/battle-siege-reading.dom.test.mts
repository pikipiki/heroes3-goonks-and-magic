import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { createSiegeReading } from '../../generated/web/battle-siege-reading.mjs'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type { SiegeReader } from '../../src/browser/battle-siege-sheet.types.mts'
import type { BattleState } from '../../src/browser/battle-state.mts'

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

const PIECES = [
  { index: 2, x: 720, y: 158, w: 80, h: 300 },
  { index: 4, x: 528, y: 350, w: 150, h: 206 },
  { index: 8, x: 569, y: 35, w: 50, h: 126 },
  { index: 17, x: 557, y: 24, w: 90, h: 110 },
]
const GATE = { hex: 96, x: 520, y: 322, siegeWall: true, wallPart: 7 }
const STATE: BattleState = {
  battleCells: [
    { ...GATE, wallState: 2, kind: 0 },
    { hex: 5, x: 102, y: 280 },
  ],
}

beforeEach(() => {
  vi.stubGlobal('goonkSiegeAtlas', document.createElement('canvas'))
  vi.stubGlobal('goonkSiegePieces', PIECES)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function drawWith(isAble = true) {
  const { context, named } = createFakeContext()

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    isAble ? context : null,
  )

  return named
}

it('reads the walls and keeps their first picture', () => {
  const named = drawWith()
  const { read, forget }: SiegeReader = createSiegeReading()
  const first = read(STATE, false)

  expect(first?.cells).toEqual([
    { x: 520, y: 322, part: 7, strength: 2, isOpen: true },
  ])
  expect(named('drawImage')).toHaveLength(7)

  const second = read(STATE, false)

  expect(second?.picture.version).toBe(first?.picture.version)

  forget()

  const later = read(STATE, false)

  expect(later?.picture.version).not.toBe(first?.picture.version)
})

it('draws what the engine gives', () => {
  const named = drawWith()

  vi.stubGlobal('goonkSiegePieces', [{ index: 4, w: 150, h: 206 }])

  const { read }: SiegeReader = createSiegeReading()

  read(STATE, false)

  expect(named('drawImage')).toHaveLength(3)
})

it('keeps the walls of the engine on a phone held sideways', () => {
  const named = drawWith()
  const { read }: SiegeReader = createSiegeReading()
  const siege = read(STATE, true)

  expect(siege?.drawn).toEqual(PIECES)
  expect(siege?.picture.picture).toBe(goonkSiegeAtlas)
  expect(named('drawImage')).toHaveLength(0)
})

it('reads nothing outside a siege or without a picture', () => {
  drawWith(false)

  const { read }: SiegeReader = createSiegeReading()

  expect(read(STATE, false)).toBeUndefined()

  vi.stubGlobal('goonkSiegeAtlas', undefined)

  expect(read({}, false)).toBeUndefined()
})
