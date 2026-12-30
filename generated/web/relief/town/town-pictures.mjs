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
export async function loadGround({ portrait, scenery }) {
  const [picture, backdrop, water, farPicture, farShape, cliffShape] =
    await Promise.all([
      loadBitmap(portrait),
      loadBitmap(scenery('backdrop.webp')),
      loadPixels(scenery('water.png')),
      loadPixels(scenery('far.webp')),
      loadPixels(scenery('far-shape.png')),
      loadPixels(scenery('cliff.png')),
    ])
  const brush = openPen(picture)
  const cliffPen = openPen(cliffShape)
  const landShape = { ...water, pixels: water.pixels.map((level) => ~level) }
  brush.drawImage(picture, 0, 0)
  brush.drawImage(backdrop, 0, 0)
  cliffPen.drawImage(picture, -CLIFF_PLACE.x, -CLIFF_PLACE.y)
  picture.close()
  backdrop.close()
  const ground = withShape(pixelsOf(brush), landShape)
  const distant = withShape(farPicture, farShape)
  const cliff = withShape(pixelsOf(cliffPen), cliffShape)
  return {
    ground,
    far: distant,
    cliff,
  }
}
export async function loadBuildings(artKeys, { building }) {
  return Promise.all(
    artKeys.map(async (name) => {
      const picture = await loadPixels(building(name))
      return { name, picture }
    }),
  )
}
export function buildAtlas(buildings, cliff) {
  const pictures = new Map([[CLIFF_NAME, cliff]])
  for (const { name, picture } of buildings) {
    pictures.set(name, picture)
  }
  const reliefs = new Map()
  for (const [name, picture] of pictures) {
    reliefs.set(name, reliefOf(picture, GATES.test(name) ? GATE_FORCE : 1))
  }
  const plan = planAtlas(pictures, ATLAS_WIDTH)
  const colours = fillAtlas(plan, pictures)
  spreadColours(colours)
  const relief = fillAtlas(plan, reliefs)
  return { colours, relief, areas: plan.areas }
}
export function drawAtlasWindows({ areas, colours }, { windows }) {
  const size = windowsSize(colours)
  const brush = openPen(size)
  for (const [name, area] of areas) {
    const outlines = windows[name]
    if (outlines) {
      drawWindows(brush, area, outlines)
    }
  }
  return pixelsOf(brush)
}
