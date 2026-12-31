import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const NECROPOLIS_LAND: TownLand = {
  slopes: { size: 420, height: 44, sides: 100, seed: 210 },
  flora: {
    ...FLORAS.lava,
    trunk: [0.44, 0.4, 0.4],
    rock: [0.5, 0.5, 0.56],
    grass: [0.4, 0.4, 0.3],
    crystal: [0.2, 0.75, 0.5],
  },
  cover: { colour: [0.24, 0.25, 0.22], share: 0.5 },
  stands: [
    {
      plant: 'bareOak',
      count: 16,
      height: { least: 130, most: 230 },
      edge: 420,
      room: 80,
    },
    { plant: 'grave', count: 44, height: { least: 14, most: 26 }, room: 26 },
    { plant: 'boulder', count: 12, height: { least: 12, most: 26 }, room: 30 },
    { plant: 'grass', count: 50, height: { least: 10, most: 20 } },
  ],
}
