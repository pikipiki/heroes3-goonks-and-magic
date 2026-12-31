import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { castleNameOf } from '../../generated/web/battle-siege-castles.mjs'
import { createSiegeReading } from '../../generated/web/battle-siege-reading.mjs'

import type { BattleState } from '../../src/browser/battle-state.mts'

const LOWER_WALL = { index: 11, x: 522, y: 376 }
const UPPER_WALL = { index: 12, x: 502, y: 92 }
const KEEP_CREST = { index: 15, x: 730, y: 150 }
const PIECES = [LOWER_WALL, UPPER_WALL, KEEP_CREST]
const GATE = { hex: 96, x: 520, y: 322, siegeWall: true, wallPart: 7 }
const STATE: BattleState = {
  battleCells: [
    { ...GATE, wallState: 1, kind: 0 },
    { ...GATE, hex: 29, wallPart: 5, wallState: 0 },
    { ...GATE, hex: 12, wallPart: 6, wallState: -1 },
    { ...GATE, hex: 78, wallPart: 4, wallState: 3 },
    { hex: 5, x: 102, y: 280 },
  ],
}

beforeEach(() => {
  vi.stubGlobal('goonkSiegeAtlas', document.createElement('canvas'))
  vi.stubGlobal('goonkSiegePieces', PIECES)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

it('reads the castle and the strength of its walls', () => {
  const { read } = createSiegeReading()

  expect(read(STATE)).toEqual({
    castle: 'inferno',
    strengths: {
      keep: 2,
      lowerTower: 2,
      lowerWall: 2,
      belowGate: 2,
      aboveGate: 2,
      upperWall: 0,
      upperTower: 2,
      gate: 1,
    },
    hasMoat: true,
    isGateOpen: true,
  })
})

it('sees the keep fall, but not a keep that was never built', () => {
  const { read, forget } = createSiegeReading()

  vi.stubGlobal('goonkSiegePieces', [LOWER_WALL, UPPER_WALL])

  const village = read({})

  expect(village?.hasMoat).toBe(false)
  expect(village?.strengths.keep).toBe(2)

  vi.stubGlobal('goonkSiegePieces', PIECES)
  read(STATE)
  vi.stubGlobal('goonkSiegePieces', [LOWER_WALL, UPPER_WALL])

  const fallen = read(STATE)

  expect(fallen?.hasMoat).toBe(true)
  expect(fallen?.strengths.keep).toBe(0)

  forget()

  expect(read(STATE)?.strengths.keep).toBe(2)
})

it('reads nothing outside a siege', () => {
  vi.stubGlobal('goonkSiegeAtlas', undefined)

  const { read } = createSiegeReading()

  expect(read(STATE)).toBeUndefined()
})

it.each([
  ['an unknown town', [{ index: 11, x: 1, y: 1 }, UPPER_WALL]],
  ['a wall without a place', [{ index: 11 }, { index: 12, x: 502 }]],
  ['no wall at all', []],
])('takes the first castle for %s', (_title, pieces) => {
  expect(castleNameOf(pieces)).toBe('castle')
})
