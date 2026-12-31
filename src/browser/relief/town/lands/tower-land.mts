import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const TOWER_LAND: TownLand = {
  slopes: { size: 540, height: 40, sides: 160, seed: 90 },
  flora: FLORAS.snow,
  cover: { colour: [0.64, 0.72, 0.86], share: 0.95 },
  stands: [
    {
      plant: 'fir',
      count: 26,
      height: { least: 80, most: 150 },
      edge: 400,
      room: 80,
    },
    {
      plant: 'spire',
      count: 8,
      height: { least: 120, most: 230 },
      edge: 470,
      room: 80,
    },
    {
      plant: 'crystals',
      count: 8,
      height: { least: 26, most: 56 },
      edge: 330,
      room: 80,
    },
    { plant: 'boulder', count: 12, height: { least: 12, most: 28 }, room: 30 },
  ],
}
