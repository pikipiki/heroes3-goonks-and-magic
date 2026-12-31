import { createPicture } from '../graphics/textures.mjs'
const BUILDING_CRISP = 0.35
export function createTownTextures(
  { context },
  enlarge,
  { buildings, shape, relief: reliefPicture, windows: panes },
  { width, height },
) {
  const colours = enlarge(buildings, { shape, crisp: BUILDING_CRISP })
  const relief = createPicture(context, reliefPicture)
  const windows = createPicture(context, panes)
  return { atlasSize: { width, height }, colours, relief, windows }
}
