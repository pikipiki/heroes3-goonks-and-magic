import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const CONFLUX_LAND: TownLand = {
  slopes: { size: 480, height: 40, sides: 110, seed: 610 },
  flora: {
    ...FLORAS.grass,
    leaves: [
      [0.36, 0.58, 0.46],
      [0.72, 0.5, 0.66],
      [0.46, 0.6, 0.32],
    ],
    rock: [0.66, 0.58, 0.58],
    crystal: [0.36, 0.78, 0.98],
  },
  cover: { colour: [0.36, 0.5, 0.32], share: 0.9 },
  islets: [
    { across: 170, along: 3700, rise: 330, breadth: 150 },
    { across: 420, along: 4300, rise: 420, breadth: 96 },
    { across: 850, along: 3800, rise: 390, breadth: 180 },
    { across: 650, along: 4700, rise: 270, breadth: 74 },
    { across: 940, along: 4500, rise: 230, breadth: 90 },
    { across: 300, along: 4900, rise: 220, breadth: 60 },
    { across: 60, along: 4400, rise: 210, breadth: 84 },
  ],
  stands: [
    {
      plant: 'crystals',
      count: 16,
      height: { least: 34, most: 84 },
      edge: 380,
      room: 80,
    },
    {
      plant: 'oak',
      count: 8,
      height: { least: 80, most: 140 },
      edge: 440,
      room: 80,
    },
    { plant: 'grass', count: 60, height: { least: 12, most: 22 } },
  ],
}
