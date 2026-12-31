import { PNG } from 'pngjs'
import { expect, test } from 'vitest'
import { compareStorybookPixels } from './storybook-pixels.mts'

function image(pixels: readonly (readonly number[])[]): Buffer {
  const picture = new PNG({ width: pixels.length, height: 1 })

  picture.data = Buffer.from(pixels.flat())

  return PNG.sync.write(picture)
}

test('ignores imperceptible variations of up to eight levels in the color channels', () => {
  const reference = image([[90, 100, 110, 255]])
  const actual = image([[98, 92, 117, 255]])

  expect(compareStorybookPixels(reference, actual).changedPixels).toBe(0)
})

test('tolerates two isolated changed pixels and reports them', () => {
  const reference = image([
    [90, 100, 110, 255],
    [10, 20, 30, 255],
    [10, 20, 30, 255],
  ])
  const actual = image([
    [99, 100, 110, 255],
    [10, 20, 30, 254],
    [10, 20, 30, 255],
  ])
  const result = compareStorybookPixels(reference, actual)

  expect(result.changedPixels).toBe(0)
  expect(result.toleratedPixels).toBe(2)
  expect([...result.diff.data.subarray(0, 8)]).toEqual([
    255, 176, 0, 255, 255, 176, 0, 255,
  ])
  expect([...result.diff.data.subarray(8)]).toEqual([39, 39, 39, 255])
  expect(() =>
    compareStorybookPixels(reference, image([[90, 100, 110, 255]])),
  ).toThrow('dimensions')
})

test('fails on a visible change wider than the tolerance', () => {
  const reference = image(Array.from({ length: 40 }, () => [10, 20, 30, 255]))
  const actual = image(
    Array.from({ length: 40 }, (unused, step) =>
      step < 6 ? [99, 20, 30, 255] : [10, 20, 30, 255],
    ),
  )
  const result = compareStorybookPixels(reference, actual)

  expect(result.changedPixels).toBe(6)
  expect([...result.diff.data.subarray(0, 4)]).toEqual([255, 54, 84, 255])
})
