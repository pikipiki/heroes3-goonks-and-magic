import { vi } from 'vitest'
import type { Mock } from 'vitest'
import type { PictureSize } from './graphics-fixtures.mts'

interface FakePen {
  readonly canvas: PictureSize
  readonly fillStyle: string
  readonly drawImage: Mock
  readonly fill: Mock
  readonly setTransform: Mock
}

interface FakeResponse {
  readonly ok: boolean
  readonly blob: () => Promise<string>
}

const BUILDING_SIZE = { width: 8, height: 8 }
const SIZES = new Map([
  ['portrait-v1.webp', { width: 8, height: 12 }],
  ['backdrop.webp', { width: 8, height: 4 }],
  ['land.png', { width: 4, height: 6 }],
  ['far.webp', { width: 4, height: 2 }],
  ['far-shape.png', { width: 4, height: 2 }],
])

export function createFakePen({ width, height }: PictureSize): FakePen {
  const drawImage = vi.fn()
  const fill = vi.fn()
  const setTransform = vi.fn()

  return {
    canvas: { width, height },
    fillStyle: '',
    drawImage,
    fill,
    setTransform,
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
