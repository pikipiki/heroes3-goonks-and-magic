import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const CASTLE_LAND: TownLand = {
  slopes: { size: 460, height: 34, sides: 70, seed: 0 },
  flora: FLORAS.grass,
  cover: { colour: [0.36, 0.46, 0.17], share: 0.8 },
  stands: [
    {
      plant: 'oak',
      count: 16,
      height: { least: 90, most: 170 },
      edge: 430,
      room: 80,
    },
    {
      plant: 'bush',
      count: 16,
      height: { least: 20, most: 36 },
      edge: 300,
      room: 40,
    },
    { plant: 'grass', count: 90, height: { least: 10, most: 20 } },
  ],
}
