import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createPicture } from '../graphics/textures.mjs'
import { drawSheetWindows } from './town-pictures.mjs'
import type { createEnlarge } from '../graphics/enlarge.mjs'
import type { ReliefGraphics } from '../contracts/graphics.types.mjs'
import type {
  TownLandTextures,
  TownModel,
  TownTextures,
} from '../contracts/town.types.mjs'
import type { TownPictures } from './town-pictures.types.mjs'

const BUILDING_CRISP = 0.35
const GROUND_CRISP = 0.25
const FAR_CRISP = 0.2

type Enlarge = ReturnType<typeof createEnlarge>

export function createLandTextures(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  { ground, far: distant }: TownPictures,
): TownLandTextures {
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
  const noise = createPicture(context, createNoisePicture(), {
    wrap: context.REPEAT,
  })

  return {
    ground: groundTexture,
    far: farTexture,
    noise,
  }
}

export function createTownTextures(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  { buildings, relief: reliefPicture }: TownPictures,
  { sheet, scenery }: TownModel,
): TownTextures {
  const { width, height } = sheet
  const colours = enlarge(buildings.picture, {
    shape: buildings.shape,
    crisp: BUILDING_CRISP,
  })
  const relief = createPicture(context, reliefPicture)
  const windows = createPicture(context, drawSheetWindows(sheet, scenery))

  return { atlasSize: { width, height }, colours, relief, windows }
}
