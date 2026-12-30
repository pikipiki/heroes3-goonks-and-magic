import { vi } from 'vitest'
import type { PictureSize } from './graphics-fixtures.mts'

const COLOURS = 4
const LIGHT_GREY = 200
const BUILDING_SIZE = { width: 8, height: 8 }
const SIZES = new Map([
  ['portrait-v1.webp', { width: 8, height: 12 }],
  ['backdrop.webp', { width: 8, height: 4 }],
  ['water.png', { width: 4, height: 6 }],
  ['far.webp', { width: 4, height: 2 }],
  ['far-shape.png', { width: 4, height: 2 }],
  ['cliff.png', { width: 4, height: 4 }],
])

export function createFakePen({ width, height }: PictureSize) {
  const pixels = new Uint8ClampedArray(width * height * COLOURS)

  return {
    canvas: { width, height },
    fillStyle: '',
    drawImage: vi.fn(),
    fill: vi.fn(),
    setTransform: vi.fn(),
    getImageData: () => ({ data: pixels.fill(LIGHT_GREY) }),
  }
}

export function stubPictures(
  answer: (address: string) => Promise<boolean> = () => Promise.resolve(true),
): readonly string[] {
  const asked: string[] = []

  async function load(address: string) {
    asked.push(address)
    const isFound = await answer(address)

    return { ok: isFound, blob: () => Promise.resolve(address) }
  }

  function decode(address: string) {
    const name = address.slice(address.lastIndexOf('/') + 1)
    const size = SIZES.get(name) ?? BUILDING_SIZE

    return Promise.resolve({ ...size, close: vi.fn() })
  }

  vi.stubGlobal('fetch', load)
  vi.stubGlobal('createImageBitmap', decode)
  vi.stubGlobal('Path2D', vi.fn())

  return asked
}
