import type { PixelPicture, PixelSize } from '../contracts/graphics.types.mjs'
import type {
  NamedPicture,
  TownAtlas,
  TownScenery,
} from '../contracts/town.types.mjs'
import {
  fillAtlas,
  planAtlas,
  spreadColours,
} from '../graphics/picture-atlas.mjs'
import {
  loadBitmap,
  loadPixels,
  openPen,
  pixelsOf,
  withShape,
} from '../graphics/picture-loader.mjs'
import { reliefOf } from '../graphics/picture-relief.mjs'
import { CLIFF_NAME } from './town-plan.mjs'
import { drawWindows, windowsSize } from './town-windows.mjs'

const ATLAS_WIDTH = 1024
const GATE_FORCE = 0.2
const CLIFF_PLACE = { x: 371, y: 77 }
const GATES = /^dwelling(?:Up2?)?Lvl7$/u

export interface TownFiles {
  readonly portrait: string
  readonly scenery: (name: string) => string
  readonly building: (artKey: string) => string
}

export interface TownGround {
  readonly ground: PixelPicture
  readonly far: PixelPicture
  readonly cliff: PixelPicture
}

export async function loadGround({
  portrait,
  scenery,
}: TownFiles): Promise<TownGround> {
  const [picture, backdrop, water, far, farShape, cliffShape] =
    await Promise.all([
      loadBitmap(portrait),
      loadBitmap(scenery('backdrop.webp')),
      loadPixels(scenery('water.png')),
      loadPixels(scenery('far.webp')),
      loadPixels(scenery('far-shape.png')),
      loadPixels(scenery('cliff.png')),
    ])
  const pen = openPen(picture)
  const cliffPen = openPen(cliffShape)
  const land = { ...water, pixels: water.pixels.map((wet) => ~wet) }

  pen.drawImage(picture, 0, 0)
  pen.drawImage(backdrop, 0, 0)
  cliffPen.drawImage(picture, -CLIFF_PLACE.x, -CLIFF_PLACE.y)
  picture.close()
  backdrop.close()

  return {
    ground: withShape(pixelsOf(pen), land),
    far: withShape(far, farShape),
    cliff: withShape(pixelsOf(cliffPen), cliffShape),
  }
}

export async function loadBuildings(
  artKeys: readonly string[],
  { building }: TownFiles,
): Promise<readonly NamedPicture[]> {
  return Promise.all(
    artKeys.map(async (name) => {
      const picture = await loadPixels(building(name))

      return { name, picture }
    }),
  )
}

export function buildAtlas(
  buildings: readonly NamedPicture[],
  cliff: PixelPicture,
): TownAtlas {
  const pictures = new Map([[CLIFF_NAME, cliff]])

  for (const { name, picture } of buildings) {
    pictures.set(name, picture)
  }

  const reliefs = new Map<string, PixelPicture>()

  for (const [name, picture] of pictures) {
    reliefs.set(name, reliefOf(picture, GATES.test(name) ? GATE_FORCE : 1))
  }

  const plan = planAtlas(pictures, ATLAS_WIDTH)
  const colours = fillAtlas(plan, pictures)

  spreadColours(colours)

  return { colours, relief: fillAtlas(plan, reliefs), areas: plan.areas }
}

export function drawAtlasWindows(
  { areas, colours }: TownAtlas,
  { windows }: TownScenery,
): PixelPicture {
  const size: PixelSize = windowsSize(colours)
  const pen = openPen(size)

  for (const [name, area] of areas) {
    const outlines = windows[name]

    if (outlines) {
      drawWindows(pen, area, outlines)
    }
  }

  return pixelsOf(pen)
}
