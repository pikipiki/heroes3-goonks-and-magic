import { shaded } from './masonry.mjs'
import type { LandInk } from '../nature/nature.types.mjs'
import type { CastleInk } from './castle-shape.types.mjs'
import type { CastleStyle } from './castle.types.mjs'

const MATERIALS = {
  stone: 'bricks',
  timber: 'planks',
  roof: 'tiles',
  trim: 'plain',
} satisfies Record<CastleInk, LandInk['material']>

export function castleInk(
  { stone, roof, trim }: CastleStyle,
  paint: CastleInk,
  level = 1,
): LandInk {
  const colours = { stone, roof, trim, timber: trim }

  const material = MATERIALS[paint]
  const colour = shaded(colours[paint], level)

  return { material, colour }
}
