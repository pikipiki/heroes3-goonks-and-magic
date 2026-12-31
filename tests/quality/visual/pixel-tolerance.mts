import { required } from '../../../src/browser/required-value.mts'
import type {
  PixelGrid,
  PixelImage,
  PixelPosition,
} from './pixel-tolerance.types.mts'

export const toleratedPixelBudget = 32
export const toleratedClusterSize = 4

const neighbourOffsets: readonly PixelPosition[] = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
]

function brightness(image: PixelImage, index: number): number {
  const offset = index * 4

  return (
    0.299 * required(image.data[offset], 'PNG channel') +
    0.587 * required(image.data[offset + 1], 'PNG channel') +
    0.114 * required(image.data[offset + 2], 'PNG channel')
  )
}

function samePixel(image: PixelImage, first: number, second: number): boolean {
  return (
    image.data.readUInt32BE(first * 4) === image.data.readUInt32BE(second * 4)
  )
}

function neighbours(image: PixelGrid, index: number): number[] {
  const column = index % image.width
  const row = Math.floor(index / image.width)

  return neighbourOffsets
    .map(([shiftX, shiftY]): PixelPosition => [column + shiftX, row + shiftY])
    .filter(
      ([posX, posY]) =>
        posX >= 0 && posY >= 0 && posX < image.width && posY < image.height,
    )
    .map(([posX, posY]) => posY * image.width + posX)
}

function hasManySiblings(image: PixelImage, index: number): boolean {
  const around = neighbours(image, index)
  const twins = around.filter((other) => samePixel(image, index, other))

  return twins.length + (around.length < 8 ? 1 : 0) > 2
}

function isAntialiased(
  image: PixelImage,
  other: PixelImage,
  index: number,
): boolean {
  const around = neighbours(image, index)
  const center = brightness(image, index)
  let equal = around.length < 8 ? 1 : 0
  let darkest = null
  let brightest = null
  for (const neighbour of around) {
    const delta = brightness(image, neighbour) - center
    if (delta === 0 && ++equal > 2) return false

    if (delta < 0 && (!darkest || delta < darkest.delta))
      darkest = { delta, neighbour }

    if (delta > 0 && (!brightest || delta > brightest.delta))
      brightest = { delta, neighbour }
  }

  if (!darkest || !brightest) return false

  return [darkest.neighbour, brightest.neighbour].some(
    (edge) => hasManySiblings(image, edge) && hasManySiblings(other, edge),
  )
}

export function isAntialiasingPixel(
  reference: PixelImage,
  current: PixelImage,
  index: number,
): boolean {
  return (
    isAntialiased(reference, current, index) ||
    isAntialiased(current, reference, index)
  )
}

export function largestCluster(
  width: number,
  height: number,
  pixels: readonly number[],
): number {
  const pending = new Set(pixels)
  const grid = { width, height }
  let largest = 0
  for (const start of pixels) {
    if (!pending.delete(start)) continue

    const queue = [start]
    let size = 0
    while (queue.length) {
      const index = required(queue.pop(), 'pending pixel')
      size += 1
      for (const neighbour of neighbours(grid, index))
        if (pending.delete(neighbour)) queue.push(neighbour)
    }

    largest = Math.max(largest, size)
  }

  return largest
}

export function isWithinTolerance(
  width: number,
  height: number,
  pixels: readonly number[],
): boolean {
  return (
    pixels.length <= toleratedPixelBudget &&
    largestCluster(width, height, pixels) <= toleratedClusterSize
  )
}
