import { createPicture } from '../graphics/textures.mjs'
import type { createEnlarge } from '../graphics/enlarge.mjs'
import type { ReliefGraphics } from '../contracts/graphics.types.mjs'
import type { TownSheet, TownTextures } from '../contracts/town.types.mjs'
import type { TownPictures } from './town-pictures.types.mjs'

const BUILDING_CRISP = 0.35

type Enlarge = ReturnType<typeof createEnlarge>

export function createTownTextures(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  { buildings, shape, relief: reliefPicture, windows: panes }: TownPictures,
  { width, height }: TownSheet,
): TownTextures {
  const colours = enlarge(buildings, { shape, crisp: BUILDING_CRISP })
  const relief = createPicture(context, reliefPicture)
  const windows = createPicture(context, panes)

  return { atlasSize: { width, height }, colours, relief, windows }
}
