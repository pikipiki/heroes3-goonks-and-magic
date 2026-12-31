import { FLORAS } from '../../nature/floras.mjs'
import { hills, ridges, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const SHELF = { size: 540, steps: 4, rise: 44, edge: 0.78, fall: 78 }
const WALLS = { from: 400, until: 700, size: 330, height: 430 }
const PEAKS = { from: 2900, until: 3900, size: 720, height: 720 }
const CLEFT = { size: 560, from: 0.74, depth: 130, seed: 900 }

function snowPeaks({ across, along }: LandPlace): number {
  const level = hills(across, along, SHELF.size) * SHELF.steps
  const step = Math.floor(level)
  const shelf = step + smooth(SHELF.edge, 1, level - step)
  const aside = Math.abs(across - MIDDLE)
  const wall = smooth(WALLS.from, WALLS.until, aside)
  const crags = ridges(across, along, WALLS.size) * WALLS.height
  const back = smooth(PEAKS.from, PEAKS.until, along)
  const peaks = ridges(across, along, PEAKS.size) ** 2 * PEAKS.height
  const cleft = ridges(across + CLEFT.seed, along, CLEFT.size)
  const crack = smooth(CLEFT.from, 1, cleft) * CLEFT.depth * (1 - back)

  return shelf * SHELF.rise - SHELF.fall + wall * crags + back * peaks - crack
}

export const TOWER_LAND: TownLand = {
  ground: {
    form: snowPeaks,
    paint: {
      lower: [0.46, 0.55, 0.72],
      upper: [0.62, 0.7, 0.84],
      cliff: [0.36, 0.42, 0.54],
      crest: [0.66, 0.74, 0.88],
      path: [0.42, 0.45, 0.54],
      crestFrom: -400,
      bands: 0.35,
      cracks: 0.05,
    },
    liquid: { kind: 'water', rise: -46, colour: [0.36, 0.62, 0.8] },
    paths: [
      ['fort', 'villageHall'],
      ['villageHall', 'dwellingLvl3'],
      ['dwellingLvl3', 'special1'],
      ['special1', 'marketplace'],
    ],
  },
  flora: FLORAS.snow,
  cover: { colour: [0.64, 0.72, 0.86], share: 0.95 },
  stands: [
    {
      plant: 'spire',
      count: 16,
      height: { least: 160, most: 330 },
      nearest: 1300,
      farthest: 3900,
      edge: 370,
      room: 110,
    },
    {
      plant: 'fir',
      count: 90,
      height: { least: 90, most: 190 },
      edge: 270,
      room: 48,
    },
    { plant: 'fir', count: 44, height: { least: 60, most: 120 }, room: 60 },
    { plant: 'boulder', count: 40, height: { least: 16, most: 44 }, room: 40 },
    { plant: 'crystals', count: 22, height: { least: 34, most: 80 }, room: 60 },
  ],
}
