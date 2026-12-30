import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createPicture } from '../graphics/textures.mjs'
import { drawAtlasWindows } from './town-pictures.mjs'
import type { createEnlarge } from '../graphics/enlarge.mjs'
import type { ReliefGraphics } from '../contracts/graphics.types.mjs'
import type {
  TownAtlas,
  TownLandTextures,
  TownScenery,
  TownTextures,
} from '../contracts/town.types.mjs'
import type { TownGround } from './town-pictures.types.mjs'

const BUILDING_CRISP = 0.35
const GROUND_CRISP = 0.25
const FAR_CRISP = 0.2

type Enlarge = ReturnType<typeof createEnlarge>

export function createLandTextures(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  { ground, far: distant }: TownGround,
): TownLandTextures {
  const wrap = context.MIRRORED_REPEAT
  const groundTexture = enlarge(ground, { crisp: GROUND_CRISP, wrap })
  const farTexture = enlarge(distant, { crisp: FAR_CRISP, wrap })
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
  atlas: TownAtlas,
  scenery: TownScenery,
): TownTextures {
  const { width, height } = atlas.colours
  const windowPicture = drawAtlasWindows(atlas, scenery)
  const colours = enlarge(atlas.colours, { crisp: BUILDING_CRISP })
  const relief = createPicture(context, atlas.relief)
  const windows = createPicture(context, windowPicture)

  return {
    areas: atlas.areas,
    atlasSize: { width, height },
    colours,
    relief,
    windows,
  }
}

export function deleteTownTextures(
  { context }: ReliefGraphics,
  { colours, relief, windows }: TownTextures,
): void {
  for (const texture of [colours, relief, windows]) {
    context.deleteTexture(texture)
  }
}
