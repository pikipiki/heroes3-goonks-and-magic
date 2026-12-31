import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const STRONGHOLD_LAND: TownLand = {
  slopes: { size: 480, height: 52, sides: 160, seed: 280 },
  flora: { ...FLORAS.sand, rock: [0.78, 0.5, 0.33] },
  cover: { colour: [0.6, 0.42, 0.25], share: 0.5 },
  stands: [
    {
      plant: 'cactus',
      count: 18,
      height: { least: 44, most: 90 },
      edge: 330,
      room: 80,
    },
    {
      plant: 'palm',
      count: 6,
      height: { least: 90, most: 140 },
      edge: 420,
      room: 80,
    },
    { plant: 'boulder', count: 24, height: { least: 12, most: 34 }, room: 30 },
    { plant: 'grass', count: 50, height: { least: 10, most: 20 } },
  ],
}
