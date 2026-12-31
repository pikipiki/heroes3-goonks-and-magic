import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const RAMPART_LAND: TownLand = {
  slopes: { size: 420, height: 44, sides: 120, seed: 40 },
  flora: FLORAS.grass,
  cover: { colour: [0.3, 0.42, 0.16], share: 0.8 },
  stands: [
    {
      plant: 'oak',
      count: 14,
      height: { least: 150, most: 240 },
      edge: 470,
      room: 80,
    },
    {
      plant: 'bush',
      count: 20,
      height: { least: 22, most: 40 },
      edge: 320,
      room: 40,
    },
    { plant: 'grass', count: 90, height: { least: 12, most: 22 } },
  ],
}
