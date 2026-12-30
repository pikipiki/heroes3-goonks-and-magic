import type { PixelPicture } from '../contracts/graphics.types.mjs'

const NOISE_SIZE = 256
const SEED = 7
const SEED_FACTOR = 16_807
const SEED_LIMIT = 2_147_483_647
const FIRST_GRID = 4
const LAST_GRID = 64
const FINER_WEIGHT = 0.52
const SMOOTH_FACTOR = 3
const FLAT_SLOPE = 128
const SLOPE_FACTOR = 620
const FULL_COLOUR = 255
const COLOURS_PER_PIXEL = 4
const HEIGHT_CHANNEL = 2
const ALPHA_CHANNEL = 3

function createRandom(): () => number {
  let seed = SEED

  return () => {
    seed = (seed * SEED_FACTOR) % SEED_LIMIT

    return seed / SEED_LIMIT
  }
}

function smooth(share: number): number {
  return share * share * (SMOOTH_FACTOR - 2 * share)
}

function between(first: number, second: number, share: number): number {
  return first + (second - first) * share
}

function heightIn(
  grid: Float32Array,
  rowIndex: number,
  column: number,
): number {
  const cells = Math.sqrt(grid.length)

  return Number(grid[(rowIndex % cells) * cells + (column % cells)])
}

function addGrid(
  heights: Float32Array,
  grid: Float32Array,
  weight: number,
): void {
  const cellSize = NOISE_SIZE / Math.sqrt(grid.length)

  for (let index = 0; index < heights.length; index += 1) {
    const down = Math.floor(index / NOISE_SIZE) / cellSize
    const across = (index % NOISE_SIZE) / cellSize
    const rowIndex = Math.floor(down)
    const column = Math.floor(across)
    const share = smooth(across - column)
    const upper = between(
      heightIn(grid, rowIndex, column),
      heightIn(grid, rowIndex, column + 1),
      share,
    )
    const lower = between(
      heightIn(grid, rowIndex + 1, column),
      heightIn(grid, rowIndex + 1, column + 1),
      share,
    )
    const height = between(upper, lower, smooth(down - rowIndex))

    heights[index] = Number(heights[index]) + weight * height
  }
}

function createHeights(): Float32Array {
  const random = createRandom()
  const heights = new Float32Array(NOISE_SIZE * NOISE_SIZE)
  let weight = 1

  for (let cells = FIRST_GRID; cells <= LAST_GRID; cells *= 2) {
    const grid = Float32Array.from({ length: cells * cells }, random)

    addGrid(heights, grid, weight)
    weight *= FINER_WEIGHT
  }

  const lowest = heights.reduce((least, height) => Math.min(least, height))
  const highest = heights.reduce((most, height) => Math.max(most, height))

  return heights.map((height) => (height - lowest) / (highest - lowest))
}

function slopeColour(difference: number): number {
  const colour = FLAT_SLOPE + difference * SLOPE_FACTOR

  return Math.min(FULL_COLOUR, Math.max(0, colour))
}

function wrappedHeight(
  heights: Float32Array,
  column: number,
  rowIndex: number,
): number {
  const wrappedColumn = (column + NOISE_SIZE) % NOISE_SIZE
  const wrappedRow = (rowIndex + NOISE_SIZE) % NOISE_SIZE

  return Number(heights[wrappedRow * NOISE_SIZE + wrappedColumn])
}

export function createNoisePicture(): PixelPicture {
  const heights = createHeights()
  const pixels = new Uint8Array(heights.length * COLOURS_PER_PIXEL)

  for (let index = 0; index < heights.length; index += 1) {
    const column = index % NOISE_SIZE
    const rowIndex = Math.floor(index / NOISE_SIZE)
    const start = index * COLOURS_PER_PIXEL
    const across =
      wrappedHeight(heights, column + 1, rowIndex) -
      wrappedHeight(heights, column - 1, rowIndex)
    const down =
      wrappedHeight(heights, column, rowIndex + 1) -
      wrappedHeight(heights, column, rowIndex - 1)

    pixels[start] = slopeColour(across)
    pixels[start + 1] = slopeColour(down)
    pixels[start + HEIGHT_CHANNEL] =
      wrappedHeight(heights, column, rowIndex) * FULL_COLOUR
    pixels[start + ALPHA_CHANNEL] = FULL_COLOUR
  }

  return { width: NOISE_SIZE, height: NOISE_SIZE, pixels }
}
