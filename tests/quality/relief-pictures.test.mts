import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  loadBitmap,
  openPen,
} from '../../generated/web/relief/graphics/picture-loader.mjs'
import { drawWindows } from '../../generated/web/relief/town/town-windows.mjs'
import { createFakePage } from './relief/graphics-fixtures.mts'
import { createFakePen, stubPictures } from './relief/picture-fixtures.mts'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the loaded pictures', () => {
  it('names the picture that is missing', async () => {
    stubPictures(() => Promise.resolve(false))

    await expect(loadBitmap('town/lost.webp')).rejects.toThrow('town/lost.webp')
  })

  it('reports a browser without a drawing surface', () => {
    createFakePage(() => null)

    expect(() => openPen({ width: 2, height: 2 })).toThrow('drawing surface')
  })

  it('paints each kind of window with its own strength', () => {
    const outlines: string[] = []
    const brush = createFakePen({ width: 8, height: 8 })

    vi.stubGlobal('Path2D', function rememberOutline(outline: string) {
      outlines.push(outline)
    })

    drawWindows(
      brush,
      { x: 3, y: 5, w: 8, h: 8 },
      { glass: 'M1 1L2 2ZM3 3L4 4Z', lamp: 'M5 5L6 6Z' },
    )

    expect(outlines).toEqual(['M1 1L2 2Z', 'M3 3L4 4Z', 'M5 5L6 6Z'])
    expect(brush.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 6, 10)
    expect(brush.fillStyle).toBe('rgb(255 0 0)')
  })
})
