import { createPicture } from '../graphics/textures.mjs'
import type { createEnlarge } from '../graphics/enlarge.mjs'
import type { ReliefGraphics } from '../contracts/graphics.types.mjs'
import type {
  TownPaintings,
  TownSheet,
  TownTextures,
} from '../contracts/town.types.mjs'
import type { TownPictures } from './town-pictures.types.mjs'

const BUILDING_CRISP = 0.35
const GROUND_CRISP = 0.25
const FAR_CRISP = 0.2

type Enlarge = ReturnType<typeof createEnlarge>

export function createPaintings(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  { ground, far: distant }: TownPictures,
): TownPaintings {
  const wrap = context.MIRRORED_REPEAT
  const groundTexture = enlarge(ground.picture, {
    shape: ground.shape,
    crisp: GROUND_CRISP,
    wrap,
  })
  const farTexture = enlarge(distant.picture, {
    shape: distant.shape,
    crisp: FAR_CRISP,
    wrap,
  })

  return { ground: groundTexture, far: farTexture }
}

export function createTownTextures(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  { buildings, relief: reliefPicture, windows: panes }: TownPictures,
  { width, height }: TownSheet,
): TownTextures {
  const colours = enlarge(buildings.picture, {
    shape: buildings.shape,
    crisp: BUILDING_CRISP,
  })
  const relief = createPicture(context, reliefPicture)
  const windows = createPicture(context, panes)

  return { atlasSize: { width, height }, colours, relief, windows }
}
