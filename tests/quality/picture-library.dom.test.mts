import { afterEach, expect, it, vi } from 'vitest'
import { createPictureLibrary } from '../../generated/web/picture-library.mjs'

const CASTLE = './castle.webp'
const LOST = './lost.webp'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('publishes each picture once it is decoded or missing', async () => {
  const decode = vi.fn(async (path: string) => path === CASTLE)
  const library = createPictureLibrary(decode)

  await library.load([CASTLE, LOST])

  expect(library.pictures.read()).toEqual(
    new Map([
      [CASTLE, true],
      [LOST, false],
    ]),
  )
})

it('decodes a ready picture only once', async () => {
  const decode = vi.fn(async () => true)
  const library = createPictureLibrary(decode)

  await Promise.all([library.load([CASTLE]), library.load([CASTLE])])
  await library.load([CASTLE])

  expect(decode).toHaveBeenCalledOnce()
})

it('tries a missing picture again only when it is needed', async () => {
  const decode = vi.fn(async () => false)
  const library = createPictureLibrary(decode)

  library.warm([LOST])
  await library.load([LOST])

  library.warm([LOST])

  expect(decode).toHaveBeenCalledOnce()

  await library.load([LOST])

  expect(decode).toHaveBeenCalledTimes(2)
})

function createBrowserPicture(): HTMLImageElement {
  const picture = document.createElement('img')

  async function decode(): Promise<void> {
    if (picture.getAttribute('src') !== CASTLE) {
      throw new Error('This picture does not exist')
    }
  }

  return Object.assign(picture, { decode })
}

it('decodes with the browser by default', async () => {
  vi.stubGlobal('Image', vi.fn(createBrowserPicture))

  const library = createPictureLibrary()

  await library.load([CASTLE, LOST])

  expect(library.pictures.read()).toEqual(
    new Map([
      [CASTLE, true],
      [LOST, false],
    ]),
  )
})
