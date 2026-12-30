import { createEnlarge } from '../graphics/enlarge.mjs'
import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createPicture } from '../graphics/textures.mjs'
import { drawAtlasWindows } from './town-pictures.mjs'
const BUILDING_CRISP = 0.35
const GROUND_CRISP = 0.25
const FAR_CRISP = 0.2
export function createLandTextures({ context }, enlarge, { ground, far }) {
  const wrap = context.MIRRORED_REPEAT
  return {
    ground: enlarge(ground, { crisp: GROUND_CRISP, wrap }),
    far: enlarge(far, { crisp: FAR_CRISP, wrap }),
    noise: createPicture(context, createNoisePicture(), {
      wrap: context.REPEAT,
    }),
  }
}
export function createTownTextures({ context }, enlarge, atlas, scenery) {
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
export function deleteTownTextures({ context }, { colours, relief, windows }) {
  for (const texture of [colours, relief, windows]) {
    context.deleteTexture(texture)
  }
}
