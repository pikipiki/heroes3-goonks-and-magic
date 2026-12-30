import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  fillAtlas,
  planAtlas,
  spreadColours,
} from '../../generated/web/relief/graphics/picture-atlas.mjs'
import {
  loadBitmap,
  openPen,
  withShape,
} from '../../generated/web/relief/graphics/picture-loader.mjs'
import { reliefOf } from '../../generated/web/relief/graphics/picture-relief.mjs'
import { drawWindows } from '../../generated/web/relief/town/town-windows.mjs'
import { createFakePage } from './relief/graphics-fixtures.mts'
import { createFakePen, stubPictures } from './relief/picture-fixtures.mts'

import type { PixelPicture } from '../../src/browser/relief/contracts/graphics.types.mts'

const RED = [200, 0, 0, 255]
const CLEAR = [0, 0, 0, 0]

function picture(
  width: number,
  colours: readonly (readonly number[])[],
): PixelPicture {
  const pixels = Uint8Array.from(colours.flat())

  return { width, height: colours.length / width, pixels }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the common picture of the buildings', () => {
  it('starts a new row when a picture no longer fits', () => {
    const pictures = new Map([
      ['small', { width: 20, height: 10 }],
      ['tall', { width: 30, height: 40 }],
      ['wide', { width: 50, height: 20 }],
    ])

    const plan = planAtlas(pictures, 64)

    expect(plan.areas.get('tall')).toEqual({ x: 4, y: 4, w: 30, h: 40 })
    expect(plan.areas.get('wide')).toEqual({ x: 4, y: 52, w: 50, h: 20 })
    expect(plan.areas.get('small')).toEqual({ x: 4, y: 80, w: 20, h: 10 })
    expect(plan.height).toBe(128)
  })

  it('copies each planned picture and spreads its edge colours', () => {
    const red = picture(1, [RED])
    const pictures = new Map([['red', red]])
    const plan = planAtlas(pictures, 64)
    const unplanned = new Map([...pictures, ['other', red]])

    const atlas: PixelPicture = fillAtlas(plan, unplanned)
    const inside = (4 * 64 + 4) * 4
    const beside = inside + 4
    const far = inside + 5 * 4

    spreadColours(atlas)

    expect([...atlas.pixels.slice(inside, inside + 4)]).toEqual(RED)
    expect([...atlas.pixels.slice(beside, beside + 4)]).toEqual([200, 0, 0, 0])
    expect([...atlas.pixels.slice(far, far + 4)]).toEqual(CLEAR)
  })
})

describe('the relief drawn from a picture', () => {
  it('turns the sides of a shape away from its middle', () => {
    const row = Array.from({ length: 16 }, () => RED)
    const block = picture(16, Array.from({ length: 16 }, () => row).flat())

    const relief: PixelPicture = reliefOf(block)
    const middleRow = 8 * 16
    const [left, middle, right] = [0, 8, 15].map((column) =>
      Number(relief.pixels[(middleRow + column) * 4]),
    )

    expect(relief.pixels).toHaveLength(block.pixels.length)
    expect(left).toBeLessThan(Number(middle))
    expect(right).toBeGreaterThan(Number(middle))
  })

  it('stays flat where the picture is empty', () => {
    const relief: PixelPicture = reliefOf(picture(1, [CLEAR]), 0.2)

    expect([...relief.pixels]).toEqual([127, 127, 255, 255])
  })
})

describe('the loaded pictures', () => {
  it('cuts a picture with a smaller shape', () => {
    const large = picture(2, [RED, RED, RED, RED])
    const shape = picture(1, [[90, 0, 0, 255]])

    const cut: PixelPicture = withShape(large, shape)

    expect(cut.pixels[3]).toBe(90)
    expect(cut.pixels[15]).toBe(90)
    expect(cut.pixels[0]).toBe(200)
  })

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
    const pen = createFakePen({ width: 8, height: 8 })

    vi.stubGlobal('Path2D', function rememberOutline(outline: string) {
      outlines.push(outline)
    })

    drawWindows(
      pen,
      { x: 3, y: 5, w: 8, h: 8 },
      { glass: 'M1 1L2 2ZM3 3L4 4Z', lamp: 'M5 5L6 6Z' },
    )

    expect(outlines).toEqual(['M1 1L2 2Z', 'M3 3L4 4Z', 'M5 5L6 6Z'])
    expect(pen.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 6, 10)
    expect(pen.fillStyle).toBe('rgb(255 0 0)')
  })
})
