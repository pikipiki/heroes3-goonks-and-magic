import { PNG } from 'pngjs'
import { expect, test } from 'vitest'
import { compareStorybookPixels } from './storybook-pixels.mts'
import {
  isAntialiasingPixel,
  isWithinTolerance,
  largestCluster,
  toleratedClusterSize,
  toleratedPixelBudget,
} from './visual/pixel-tolerance.mts'

const dark = [20, 20, 20, 255]
const light = [240, 240, 240, 255]
const middle = [130, 130, 130, 255]

function picture(
  width: number,
  height: number,
  paint: (column: number, row: number) => number[],
): PNG {
  const image = new PNG({ width, height })

  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++)
      image.data.set(paint(column, row), (row * width + column) * 4)

  return image
}

const edge: (column: number) => number[] = (column) =>
  column < 3 ? dark : light

const softenedEdge: (column: number) => number[] = (column) => {
  if (column < 3) {
    return dark
  }

  return column === 3 ? middle : light
}

test('recognises a softened edge between two flat areas as antialiasing', () => {
  const reference = picture(7, 5, edge)
  const current = picture(7, 5, softenedEdge)

  expect(isAntialiasingPixel(reference, current, 2 * 7 + 3)).toBe(true)
})

test('does not treat a changed flat area or a lone line as antialiasing', () => {
  const flat = picture(5, 5, () => dark)
  const spot = picture(5, 5, (column, row) =>
    column === 2 && row === 2 ? light : dark,
  )

  expect(isAntialiasingPixel(flat, spot, 12)).toBe(false)

  const line = picture(5, 5, (column) => (column === 2 ? light : dark))
  const ramp = picture(5, 5, (column, row) => {
    if (column === 2) {
      return light
    }

    return row < 2 ? middle : dark
  })

  expect(isAntialiasingPixel(line, ramp, 7)).toBe(false)

  const noise = picture(3, 3, (column, row) => [
    column * 60 + row * 7,
    column * 60 + row * 7,
    column * 60 + row * 7,
    255,
  ])

  expect(isAntialiasingPixel(noise, noise, 4)).toBe(false)
})

test('measures the largest group of touching pixels', () => {
  expect(largestCluster(4, 4, [])).toBe(0)
  expect(largestCluster(4, 4, [0, 5, 10, 15, 3])).toBe(4)
  expect(largestCluster(4, 4, [0, 2, 8, 10])).toBe(1)
})

test('tolerates a few scattered pixels but never a patch or a large change', () => {
  const scattered = Array.from(
    { length: toleratedPixelBudget },
    (unused, step) => step * 3,
  )

  expect(isWithinTolerance(200, 1, scattered)).toBe(true)
  expect(isWithinTolerance(200, 1, [...scattered, 199])).toBe(false)

  const patch = Array.from(
    { length: toleratedClusterSize + 1 },
    (unused, step) => step,
  )

  expect(isWithinTolerance(200, 1, patch)).toBe(false)
})

test('reports antialiasing and scattered noise as tolerated pixels', () => {
  const reference = PNG.sync.write(picture(7, 5, edge))
  const current = PNG.sync.write(picture(7, 5, softenedEdge))
  const result = compareStorybookPixels(reference, current)

  expect(result.changedPixels).toBe(0)
  expect(result.toleratedPixels).toBe(5)
  expect([...result.diff.data.subarray(12, 16)]).toEqual([255, 176, 0, 255])
})

test('blocks a changed block of the screen', () => {
  const reference = PNG.sync.write(picture(8, 8, () => dark))
  const current = PNG.sync.write(
    picture(8, 8, (column, row) =>
      column > 1 && column < 6 && row > 1 && row < 6 ? light : dark,
    ),
  )
  const result = compareStorybookPixels(reference, current)

  expect(result.changedPixels).toBe(16)
  expect(result.toleratedPixels).toBe(0)
})
