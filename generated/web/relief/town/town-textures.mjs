import { createNoisePicture } from '../graphics/noise-picture.mjs'
import { createPicture } from '../graphics/textures.mjs'
import { drawSheetWindows } from './town-pictures.mjs'
const BUILDING_CRISP = 0.35
const GROUND_CRISP = 0.25
const FAR_CRISP = 0.2
export function createLandTextures(
  { context },
  enlarge,
  { ground, far: distant },
) {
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
  { context },
  enlarge,
  { buildings, relief: reliefPicture },
  { sheet, scenery },
) {
  const { width, height } = sheet
  const colours = enlarge(buildings.picture, {
    shape: buildings.shape,
    crisp: BUILDING_CRISP,
  })
  const relief = createPicture(context, reliefPicture)
  const windows = createPicture(context, drawSheetWindows(sheet, scenery))
  return { atlasSize: { width, height }, colours, relief, windows }
}
