import { vi } from 'vitest'
import type { Mock } from 'vitest'
import type { PictureSize } from './graphics-fixtures.mts'

interface FakePen {
  readonly canvas: PictureSize
  readonly fillStyle: string
  readonly drawImage: Mock
  readonly fill: Mock
  readonly setTransform: Mock
  readonly getImageData: () => object
}

interface FakeResponse {
  readonly ok: boolean
  readonly blob: () => Promise<string>
}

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

export function createFakePen({ width, height }: PictureSize): FakePen {
  const pixels = new Uint8ClampedArray(width * height * COLOURS)
  const drawImage = vi.fn()
  const fill = vi.fn()
  const setTransform = vi.fn()

  const greyPicture = Object.fromEntries([['data', pixels.fill(LIGHT_GREY)]])

  function getImageData(): object {
    return greyPicture
  }

  return {
    canvas: { width, height },
    fillStyle: '',
    drawImage,
    fill,
    setTransform,
    getImageData,
  }
}

export function stubPictures(
  answer: (address: string) => Promise<boolean> = () => Promise.resolve(true),
): readonly string[] {
  const asked: string[] = []

  async function load(address: string): Promise<FakeResponse> {
    asked.push(address)
    const isFound = await answer(address)

    function blob(): Promise<string> {
      return Promise.resolve(address)
    }

    return { ok: isFound, blob }
  }

  function decode(address: string): Promise<object> {
    const name = address.slice(address.lastIndexOf('/') + 1)
    const size = SIZES.get(name) ?? BUILDING_SIZE

    return Promise.resolve({ ...size, close: vi.fn() })
  }

  vi.stubGlobal('fetch', load)
  vi.stubGlobal('createImageBitmap', decode)
  vi.stubGlobal('Path2D', vi.fn())

  return asked
}
