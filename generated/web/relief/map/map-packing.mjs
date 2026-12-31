import { packThings } from './map-things.mjs'
import { packSmoke, PUFFS } from './volcanoes.mjs'
const ALWAYS_SHOWN = new Map()
export function packMap({
  flat: lying,
  standing: upright,
  opacities,
  quality,
}) {
  const flat = packThings(lying, ALWAYS_SHOWN)
  const standing = packThings(upright, opacities)
  const smoke = packSmoke(upright, opacities, PUFFS[quality])
  return { flat, standing, smoke }
}
