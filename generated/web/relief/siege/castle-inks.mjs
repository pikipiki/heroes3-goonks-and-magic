import { shaded } from './masonry.mjs'
const MATERIALS = {
  stone: 'bricks',
  timber: 'planks',
  roof: 'tiles',
  trim: 'plain',
}
export function castleInk({ stone, roof, trim }, paint, level = 1) {
  const colours = { stone, roof, trim, timber: trim }
  const material = MATERIALS[paint]
  const colour = shaded(colours[paint], level)
  return { material, colour }
}
