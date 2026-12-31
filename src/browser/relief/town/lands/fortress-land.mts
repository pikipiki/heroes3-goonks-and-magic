import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const FORTRESS_LAND: TownLand = {
  slopes: { size: 460, height: 20, sides: 50, seed: 330 },
  flora: FLORAS.swamp,
  cover: { colour: [0.24, 0.31, 0.13], share: 0.8 },
  stands: [
    {
      plant: 'willow',
      count: 16,
      height: { least: 150, most: 240 },
      edge: 430,
      room: 80,
    },
    { plant: 'reeds', count: 60, height: { least: 22, most: 44 }, edge: 330 },
    {
      plant: 'bush',
      count: 16,
      height: { least: 18, most: 32 },
      edge: 300,
      room: 40,
    },
    { plant: 'grass', count: 60, height: { least: 12, most: 22 } },
  ],
}
