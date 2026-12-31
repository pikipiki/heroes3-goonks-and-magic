import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  loadBitmap,
  openPen,
} from '../../generated/web/relief/graphics/picture-loader.mjs'
import { createFakePage } from './relief/graphics-fixtures.mts'
import { stubPictures } from './relief/picture-fixtures.mts'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the loaded pictures', () => {
  it('names the picture that is missing', async () => {
    stubPictures(() => Promise.resolve(false))

    await expect(loadBitmap('town/lost.webp')).rejects.toThrow('town/lost.webp')
  })

  it('decodes the picture that was found', async () => {
    const asked = stubPictures()

    await expect(loadBitmap('town/land.png')).resolves.toMatchObject({
      width: 4,
      height: 6,
    })

    expect(asked).toEqual(['town/land.png'])
  })

  it('opens a drawing surface of the wanted size', () => {
    createFakePage((_kind, canvas) => ({ canvas }))

    expect(openPen({ width: 5, height: 3 }).canvas).toMatchObject({
      width: 5,
      height: 3,
    })
  })

  it('reports a browser without a drawing surface', () => {
    createFakePage(() => null)

    expect(() => openPen({ width: 2, height: 2 })).toThrow('drawing surface')
  })
})
