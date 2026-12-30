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

function heightIn(grid: Float32Array, row: number, column: number): number {
  const cells = Math.sqrt(grid.length)

  return Number(grid[(row % cells) * cells + (column % cells)])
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
    const row = Math.floor(down)
    const column = Math.floor(across)
    const share = smooth(across - column)
    const upper = between(
      heightIn(grid, row, column),
      heightIn(grid, row, column + 1),
      share,
    )
    const lower = between(
      heightIn(grid, row + 1, column),
      heightIn(grid, row + 1, column + 1),
      share,
    )
    const height = between(upper, lower, smooth(down - row))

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

export function createNoisePicture(): PixelPicture {
  const heights = createHeights()
  const pixels = new Uint8Array(heights.length * COLOURS_PER_PIXEL)

  function heightAt(column: number, row: number): number {
    const wrappedColumn = (column + NOISE_SIZE) % NOISE_SIZE
    const wrappedRow = (row + NOISE_SIZE) % NOISE_SIZE

    return Number(heights[wrappedRow * NOISE_SIZE + wrappedColumn])
  }

  for (let index = 0; index < heights.length; index += 1) {
    const column = index % NOISE_SIZE
    const row = Math.floor(index / NOISE_SIZE)
    const start = index * COLOURS_PER_PIXEL
    const across = heightAt(column + 1, row) - heightAt(column - 1, row)
    const down = heightAt(column, row + 1) - heightAt(column, row - 1)

    pixels[start] = slopeColour(across)
    pixels[start + 1] = slopeColour(down)
    pixels[start + HEIGHT_CHANNEL] = heightAt(column, row) * FULL_COLOUR
    pixels[start + ALPHA_CHANNEL] = FULL_COLOUR
  }

  return { width: NOISE_SIZE, height: NOISE_SIZE, pixels }
}
