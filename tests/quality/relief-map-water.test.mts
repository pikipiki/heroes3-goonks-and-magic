import { describe, expect, it } from 'vitest'

import { isLyingSprite } from '../../generated/web/relief/map/lying-sprites.mjs'
import { shapeOf } from '../../generated/web/relief/map/sprite-shape.mjs'
import {
  WATER_LEVELS,
  waterLevels,
} from '../../generated/web/relief/map/water-depth.mjs'

import type { MapSprite } from '../../src/browser/relief/map/map-world.types.mts'
import type { SpriteShape } from '../../src/browser/relief/map/sprite-shape.types.mts'

const WINDOW = 64
const LAND = 1
const OCEAN = 3
const RIVER = 5

function levelsAcross(kinds: readonly number[]): number[] {
  const tiles = new Uint8Array(WINDOW * WINDOW).fill(OCEAN)

  for (let line = 0; line < WINDOW; line += 1) {
    tiles.set(kinds, line * WINDOW)
  }

  const start = WINDOW * 9
  const levels: Uint8Array = waterLevels(tiles)

  return [...levels.subarray(start, start + kinds.length)]
}

function createSquare(size: number, empty: number): MapSprite {
  const pixels = new Uint8Array(size * size * 4)

  pixels.fill(255, 0, (size - empty) * size * 4)

  return { name: 1, width: size, height: size, pixels }
}

describe('the depth of the water', () => {
  it('grows away from the land', () => {
    const { shore, slope, deep } = WATER_LEVELS

    expect(levelsAcross([LAND, OCEAN, OCEAN, OCEAN, OCEAN])).toEqual([
      0,
      shore,
      slope,
      deep,
      deep,
    ])
  })

  it('goes on from a river to the sea', () => {
    const { river, slope, deep } = WATER_LEVELS
    const levels = levelsAcross([LAND, RIVER, OCEAN, OCEAN, OCEAN])

    expect(levels).toEqual([0, river, deep, deep, deep])
    expect(river).toBeLessThan(slope)
  })

  it('does not tell where an unknown shore lies', () => {
    const { deep } = WATER_LEVELS

    expect(levelsAcross([0, 0, OCEAN, OCEAN])).toEqual([0, 0, deep, deep])
  })
})

describe('the drawings that lie on the ground', () => {
  it('compares the lowest painted lines', () => {
    const shape: SpriteShape | undefined = shapeOf(createSquare(20, 3))
    const sameShape: SpriteShape | undefined = shapeOf(createSquare(20, 0))

    expect(shape).toMatchObject({ left: 0, bottom: 17 })
    expect(shape?.code).toBe(sameShape?.code)
  })

  it('knows the river mouths and nothing else', () => {
    const square = createSquare(20, 3)
    const code: number = shapeOf(square)?.code ?? 0

    expect(isLyingSprite(square)).toBe(false)
    expect(isLyingSprite(square, new Set([code]))).toBe(true)
    expect(isLyingSprite(createSquare(8, 0))).toBe(false)
    expect(isLyingSprite(createSquare(8, 8))).toBe(false)
  })
})
