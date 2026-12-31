import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const GOONK_LAND: TownLand = {
  slopes: { size: 380, height: 40, sides: 90, seed: 480 },
  flora: { ...FLORAS.swamp, leaves: FLORAS.grass.leaves },
  cover: { colour: [0.26, 0.4, 0.13], share: 0.8 },
  stands: [
    {
      plant: 'palm',
      count: 12,
      height: { least: 130, most: 220 },
      edge: 440,
      room: 80,
    },
    {
      plant: 'bush',
      count: 16,
      height: { least: 20, most: 36 },
      edge: 330,
      room: 40,
    },
    { plant: 'grass', count: 60, height: { least: 12, most: 22 } },
  ],
}
