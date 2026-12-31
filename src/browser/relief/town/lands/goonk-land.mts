import { FLORAS } from '../../nature/floras.mjs'
import { hills, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const ROLL = { size: 380, height: 50, fall: 14 }
const SIDES = { from: 380, until: 760, height: 90 }
const TABLES = {
  from: 3500,
  until: 3700,
  size: 560,
  least: 0.5,
  most: 0.6,
  height: 300,
  seed: 480,
}
const LAGOON = { until: 330, from: 40, depth: 60, size: 300, sway: 260 }

function jungle({ across, along }: LandPlace): number {
  const roll = hills(across, along, ROLL.size)
  const side = smooth(SIDES.from, SIDES.until, Math.abs(across - MIDDLE))
  const block = hills(across + TABLES.seed, along, TABLES.size)
  const back = smooth(TABLES.from, TABLES.until, along)
  const table = back * smooth(TABLES.least, TABLES.most, block)
  const sway = (hills(across, along, LAGOON.size) - 1 / 2) * LAGOON.sway
  const lagoon = 1 - smooth(LAGOON.from, LAGOON.until, along + sway)
  const land = roll * ROLL.height - ROLL.fall + side * SIDES.height * roll

  return land + table * TABLES.height - lagoon * LAGOON.depth
}

export const GOONK_LAND: TownLand = {
  ground: {
    form: jungle,
    paint: {
      lower: [0.24, 0.37, 0.12],
      upper: [0.42, 0.47, 0.15],
      cliff: [0.44, 0.42, 0.34],
      crest: [0.26, 0.4, 0.15],
      path: [0.58, 0.46, 0.27],
      crestFrom: 150,
      bands: 0.6,
      cracks: 0.1,
    },
    liquid: { kind: 'water', rise: -14, colour: [0.14, 0.42, 0.36] },
    paths: [],
  },
  flora: { ...FLORAS.swamp, leaves: FLORAS.grass.leaves },
  cover: { colour: [0.26, 0.4, 0.13], share: 0.8 },
  stands: [
    {
      plant: 'palm',
      count: 44,
      height: { least: 170, most: 300 },
      edge: 340,
      room: 70,
    },
    {
      plant: 'willow',
      count: 90,
      height: { least: 220, most: 340 },
      edge: 200,
      nearest: 2300,
      farthest: 4300,
      room: 50,
    },
    { plant: 'palm', count: 26, height: { least: 90, most: 160 }, room: 70 },
    { plant: 'mushroom', count: 20, height: { least: 40, most: 80 }, room: 60 },
    { plant: 'bush', count: 60, height: { least: 26, most: 52 }, room: 40 },
    { plant: 'boulder', count: 24, height: { least: 14, most: 36 }, room: 30 },
    { plant: 'grass', count: 150, height: { least: 14, most: 30 } },
    { plant: 'reeds', count: 80, height: { least: 30, most: 56 }, isWet: true },
  ],
}
