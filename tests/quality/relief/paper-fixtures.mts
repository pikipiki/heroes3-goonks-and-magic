import { createFakeContext } from './graphics-fixtures.mts'
import type { FakeContext, PictureSize } from './graphics-fixtures.mts'

const CHANNELS = 4
const SOLID_GREY = [100, 100, 100, 255]

function createPixelPicture(shades: Uint8ClampedArray): object {
  return Object.fromEntries([['data', shades]])
}

function addColorStop(): void {
  return undefined
}

export function createPaper({ width, height }: PictureSize): FakeContext {
  function getImageData(): object {
    const shades = new Uint8ClampedArray(width * height * CHANNELS)

    shades.set(SOLID_GREY)

    return createPixelPicture(shades)
  }

  function createLinearGradient(): object {
    return { addColorStop }
  }

  return createFakeContext({
    canvas: { width, height },
    getImageData,
    createLinearGradient,
  })
}
