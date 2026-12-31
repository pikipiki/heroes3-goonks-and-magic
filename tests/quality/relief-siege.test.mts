import { describe, expect, it } from 'vitest'

import { createCastlePart } from '../../generated/web/relief/siege/castle-mesh.mjs'
import { createCastleDrawing } from '../../generated/web/relief/siege/castle-drawing.mjs'
import { CASTLE_STYLES } from '../../generated/web/relief/siege/castle-styles.mjs'
import { wallAcross } from '../../generated/web/relief/siege/wall-line.mjs'
import { BYTES_PER_POINT } from '../../generated/web/relief/nature/land-pack.mjs'
import { SIEGE } from './relief/battle-fixtures.mts'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type {
  CastleName,
  SiegeReading,
  SiegeStrengths,
} from '../../src/browser/relief/contracts/siege.types.mts'
import type { LandMesh } from '../../src/browser/relief/nature/nature.types.mts'
import type { CastleDrawing } from '../../src/browser/relief/siege/castle-drawing.types.mts'
import type { CastlePart } from '../../src/browser/relief/siege/castle.types.mts'

const NUMBERS_PER_POINT = BYTES_PER_POINT / 4
const LAST_CELL = { across: 740, highest: 112, lowest: 532 }
const CASTLES: readonly CastleName[] = [
  'castle',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
]
const WALLS: readonly CastlePart[] = [
  'upperWall',
  'aboveGate',
  'belowGate',
  'lowerWall',
]
const TOWERS: readonly CastlePart[] = ['upperTower', 'lowerTower', 'keep']
const PARTS: readonly CastlePart[] = ['grounds', 'gate', ...WALLS, ...TOWERS]

function castleWith(
  changes: Partial<SiegeStrengths>,
  others: Partial<SiegeReading> = {},
): SiegeReading {
  const strengths = { ...SIEGE.strengths, ...changes }

  return { ...SIEGE, ...others, strengths }
}

function partOf(part: CastlePart, siege = SIEGE): LandMesh {
  const style = CASTLE_STYLES[siege.castle]

  return createCastlePart(part, { ...siege, style })
}

function placesOf({ points }: LandMesh): readonly (readonly number[])[] {
  const numbers = new Float32Array(points)
  const count = numbers.length / NUMBERS_PER_POINT

  return Array.from({ length: count }, (_place, index) => {
    const start = index * NUMBERS_PER_POINT

    return [...numbers.subarray(start, start + 3)]
  })
}

function highestOf(mesh: LandMesh): number {
  const places = placesOf(mesh)

  return places.reduce((most, [, height = 0]) => Math.max(most, height), 0)
}

describe('the castle under siege', () => {
  it.each(CASTLES)('builds every part of its castle: %s', (castle) => {
    const siege = castleWith({}, { castle })

    for (const part of PARTS) {
      const mesh = partOf(part, siege)
      const places = placesOf(mesh)
      const largest = mesh.triangles.reduce(
        (most, corner) => Math.max(most, corner),
        0,
      )

      expect(places.flat().every(Number.isFinite)).toBe(true)
      expect(largest).toBeLessThan(places.length)
    }
  })

  it('gives every town its own outline', () => {
    const outlines = CASTLES.map((castle) => {
      const grounds = partOf('grounds', castleWith({}, { castle }))

      return `${highestOf(grounds)} ${grounds.triangles.length}`
    })

    expect(new Set(outlines).size).toBe(CASTLES.length)
  })

  it.each(CASTLES)('leaves a low ruin of every tower: %s', (castle) => {
    for (const part of TOWERS) {
      const whole = highestOf(partOf(part, castleWith({}, { castle })))
      const broken = castleWith({ [part]: 0 }, { castle })

      expect(highestOf(partOf(part, broken))).toBeLessThan(whole * 0.6)
    }
  })

  it('digs no moat around the castle of the snow', () => {
    const castle = 'tower'
    const withMoat = partOf('grounds', castleWith({}, { castle }))
    const without = partOf(
      'grounds',
      castleWith({}, { castle, hasMoat: false }),
    )

    expect(placesOf(withMoat)).toEqual(placesOf(without))
  })
})

describe('the damage of a siege', () => {
  it.each(WALLS)('lowers a wall as it breaks: %s', (part) => {
    const whole = partOf(part)
    const cracked = partOf(part, castleWith({ [part]: 1 }))
    const broken = partOf(part, castleWith({ [part]: 0 }))

    expect(highestOf(whole)).toBeCloseTo(98)
    expect(placesOf(cracked)).not.toEqual(placesOf(whole))
    expect(highestOf(broken)).toBeLessThan(highestOf(whole))
  })

  it.each(TOWERS)('leaves the ruin of a tower: %s', (part) => {
    const whole = highestOf(partOf(part))
    const ruin = highestOf(partOf(part, castleWith({ [part]: 0 })))

    expect(ruin).toBeLessThan(whole * 0.6)
    expect(ruin).toBeGreaterThan(20)
  })

  it('shows the gate closed, damaged, open or broken', () => {
    const closed = placesOf(partOf('gate')).length
    const damaged = placesOf(partOf('gate', castleWith({ gate: 1 }))).length
    const opened = placesOf(
      partOf('gate', castleWith({}, { isGateOpen: true })),
    ).length
    const broken = highestOf(partOf('gate', castleWith({ gate: 0 })))

    expect(damaged).toBeLessThan(closed)
    expect(opened).toBeLessThan(damaged)
    expect(broken).toBeLessThan(highestOf(partOf('gate')))
  })

  it('digs the moat only around a citadel', () => {
    const withoutMoat = partOf('grounds', castleWith({}, { hasMoat: false }))

    expect(placesOf(withoutMoat).length).toBeLessThan(
      placesOf(partOf('grounds')).length,
    )
  })

  it.each(CASTLES)('leaves every cell of the troops free: %s', (castle) => {
    const grounds = partOf('grounds', castleWith({}, { castle }))
    const inside = placesOf(grounds).filter(
      ([across = 0, height = 0, away = 0]) => {
        const isAway = away > LAST_CELL.highest && away < LAST_CELL.lowest
        const isBeforeCells = across < wallAcross(away) + 40
        const isAfterCells = across > LAST_CELL.across

        return height > 1 && isAway && !isBeforeCells && !isAfterCells
      },
    )

    expect(inside).toHaveLength(0)
  })

  it('keeps the line of the wall far from the field', () => {
    expect(wallAcross(-2000)).toBeCloseTo(1010)
    expect(wallAcross(322)).toBeCloseTo(504)
    expect(wallAcross(3000)).toBeCloseTo(1010)
  })
})

describe('the drawing of the castle', () => {
  it('builds again only the part that changes', () => {
    const { context, named } = createFakeContext()
    const { follow, draw }: CastleDrawing = createCastleDrawing(context)

    expect(follow(undefined)).toBe(false)
    expect(follow(SIEGE)).toBe(true)
    expect(follow(SIEGE)).toBe(false)
    expect(named('createVertexArray')).toHaveLength(PARTS.length)

    draw()

    expect(named('drawElements')).toHaveLength(PARTS.length)
    expect(follow(castleWith({ belowGate: 1 }))).toBe(true)
    expect(named('deleteVertexArray')).toHaveLength(1)
    expect(follow(undefined)).toBe(true)
    expect(named('deleteVertexArray')).toHaveLength(PARTS.length + 1)
  })
})
