import type { ReliefGraphics } from '../contracts/graphics.types.mjs'
import type {
  TownAtlas,
  TownLandTextures,
  TownScenery,
  TownTextures,
} from '../contracts/town.types.mjs'
import { createEnlarge } from '../graphics/enlarge.mjs'
import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createPicture } from '../graphics/textures.mjs'
import { drawAtlasWindows } from './town-pictures.mjs'
import type { TownGround } from './town-pictures.mjs'

const BUILDING_CRISP = 0.35
const GROUND_CRISP = 0.25
const FAR_CRISP = 0.2

type Enlarge = ReturnType<typeof createEnlarge>

export function createLandTextures(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  { ground, far }: TownGround,
): TownLandTextures {
  const wrap = context.MIRRORED_REPEAT

  return {
    ground: enlarge(ground, { crisp: GROUND_CRISP, wrap }),
    far: enlarge(far, { crisp: FAR_CRISP, wrap }),
    noise: createPicture(context, createNoisePicture(), {
      wrap: context.REPEAT,
    }),
  }
}

export function createTownTextures(
  { context }: ReliefGraphics,
  enlarge: Enlarge,
  atlas: TownAtlas,
  scenery: TownScenery,
): TownTextures {
  const { width, height } = atlas.colours
  const windows = drawAtlasWindows(atlas, scenery)

  return {
    areas: atlas.areas,
    atlasSize: { width, height },
    colours: enlarge(atlas.colours, { crisp: BUILDING_CRISP }),
    relief: createPicture(context, atlas.relief),
    windows: createPicture(context, windows),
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
