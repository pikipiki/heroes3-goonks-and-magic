import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const DUNGEON_LAND: TownLand = {
  slopes: { size: 330, height: 40, sides: 170, seed: 60 },
  flora: {
    ...FLORAS.cave,
    rock: [0.46, 0.35, 0.5],
    crystal: [0.74, 0.3, 0.98],
    cap: [0.3, 0.72, 0.78],
  },
  cover: { colour: [0.24, 0.17, 0.28], share: 0.4 },
  stands: [
    {
      plant: 'spire',
      count: 24,
      height: { least: 260, most: 560 },
      hangs: { least: -700, most: -560 },
      nearest: 1200,
      farthest: 2600,
    },
    {
      plant: 'spire',
      count: 40,
      height: { least: 420, most: 900 },
      hangs: { least: -720, most: -520 },
      nearest: 2600,
      farthest: 5200,
    },
    {
      plant: 'mushroom',
      count: 14,
      height: { least: 36, most: 80 },
      edge: 320,
      room: 80,
    },
    {
      plant: 'crystals',
      count: 22,
      height: { least: 36, most: 90 },
      edge: 380,
      room: 80,
    },
    { plant: 'boulder', count: 14, height: { least: 12, most: 28 }, room: 30 },
  ],
}
