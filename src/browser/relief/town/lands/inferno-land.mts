import { FLORAS } from '../../nature/floras.mjs'
import type { TownLand } from '../land/town-land.types.mjs'

export const INFERNO_LAND: TownLand = {
  slopes: { size: 360, height: 46, sides: 150, seed: 140 },
  flora: FLORAS.lava,
  cover: { colour: [0.2, 0.17, 0.17], share: 0.5 },
  stands: [
    {
      plant: 'spire',
      count: 22,
      height: { least: 80, most: 200 },
      edge: 440,
      room: 80,
    },
    { plant: 'boulder', count: 20, height: { least: 12, most: 30 }, room: 30 },
    {
      plant: 'bareOak',
      count: 6,
      height: { least: 70, most: 120 },
      edge: 380,
      room: 80,
    },
  ],
}
