import { packThings } from './map-things.mjs'
import { packSmoke, PUFFS } from './volcanoes.mjs'
import type { PackedThings, ShownThings } from './map-packing.types.mjs'

const ALWAYS_SHOWN: ReadonlyMap<number, number> = new Map()

export function packMap({
  flat: lying,
  standing: upright,
  opacities,
  quality,
}: ShownThings): PackedThings {
  const flat = packThings(lying, ALWAYS_SHOWN)
  const standing = packThings(upright, opacities)
  const smoke = packSmoke(upright, opacities, PUFFS[quality])

  return { flat, standing, smoke }
}
