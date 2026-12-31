import { required } from '../../src/browser/required-value.mts'
import { PNG } from 'pngjs'
import {
  isAntialiasingPixel,
  isWithinTolerance,
} from './visual/pixel-tolerance.mts'

const channelTolerance = 8
const highlight = 0xff3654ff
const toleratedHighlight = 0xffb000ff

export function compareStorybookPixels(
  expected: Buffer,
  actual: Buffer,
): { changedPixels: number; toleratedPixels: number; diff: PNG } {
  const reference = PNG.sync.read(expected)
  const current = PNG.sync.read(actual)
  if (
    reference.width !== current.width ||
    reference.height !== current.height
  ) {
    throw new Error('Compared screenshots have different dimensions.')
  }

  const diff = new PNG({ width: reference.width, height: reference.height })
  const changed = []
  let antialiasing = 0
  for (let offset = 0; offset < diff.data.length; offset += 4) {
    const red = Math.abs(
      required(reference.data[offset], 'PNG channel') -
        required(current.data[offset], 'PNG channel'),
    )
    const green = Math.abs(
      required(reference.data[offset + 1], 'PNG channel') -
        required(current.data[offset + 1], 'PNG channel'),
    )
    const blue = Math.abs(
      required(reference.data[offset + 2], 'PNG channel') -
        required(current.data[offset + 2], 'PNG channel'),
    )
    if (
      Math.max(red, green, blue) > channelTolerance ||
      reference.data[offset + 3] !== current.data[offset + 3]
    ) {
      const index = offset / 4
      if (isAntialiasingPixel(reference, current, index)) {
        antialiasing += 1
        diff.data.writeUInt32BE(toleratedHighlight, offset)
      } else {
        changed.push(index)
        diff.data.writeUInt32BE(highlight, offset)
      }
    } else {
      const shade = Math.round(
        32 +
          0.35 *
            (0.2126 * required(reference.data[offset], 'PNG channel') +
              0.7152 * required(reference.data[offset + 1], 'PNG channel') +
              0.0722 * required(reference.data[offset + 2], 'PNG channel')),
      )
      diff.data.fill(shade, offset, offset + 3)
      diff.data[offset + 3] = 255
    }
  }

  if (isWithinTolerance(reference.width, reference.height, changed)) {
    for (const index of changed)
      diff.data.writeUInt32BE(toleratedHighlight, index * 4)

    return {
      changedPixels: 0,
      toleratedPixels: antialiasing + changed.length,
      diff,
    }
  }

  return { changedPixels: changed.length, toleratedPixels: antialiasing, diff }
}
