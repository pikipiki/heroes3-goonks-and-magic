import { FLORAS } from '../../nature/floras.mjs'
import { hills, blend, smooth } from '../land/land-noise.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const ISLANDS = { size: 480, from: 0.46, until: 0.53, seed: 610 }
const ROOF = { size: 260, height: 26, fall: 8 }
const ABYSS = -230
const RANGE = { from: 3300, until: 3500 }

function islandsInTheSky({ across, along }: LandPlace): number {
  const shape = hills(across + ISLANDS.seed, along, ISLANDS.size)
  const land = smooth(ISLANDS.from, ISLANDS.until, shape)
  const near = land * (1 - smooth(RANGE.from, RANGE.until, along))
  const roof = hills(across, along, ROOF.size) * ROOF.height - ROOF.fall

  return blend(ABYSS, roof, near)
}

export const CONFLUX_LAND: TownLand = {
  ground: {
    form: islandsInTheSky,
    paint: {
      lower: [0.3, 0.45, 0.3],
      upper: [0.44, 0.55, 0.34],
      cliff: [0.56, 0.47, 0.46],
      crest: [0.5, 0.6, 0.4],
      path: [0.74, 0.68, 0.58],
      crestFrom: 300,
      bands: 0.5,
      cracks: 0.1,
    },
    liquid: { kind: 'cloud', rise: -120, colour: [0.72, 0.8, 0.98] },
    paths: [
      ['fort', 'villageHall'],
      ['villageHall', 'dwellingLvl3'],
      ['dwellingLvl3', 'marketplace'],
    ],
  },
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
      count: 44,
      height: { least: 40, most: 116 },
      room: 70,
    },
    { plant: 'oak', count: 34, height: { least: 80, most: 150 }, room: 70 },
    { plant: 'bush', count: 40, height: { least: 22, most: 42 }, room: 40 },
    { plant: 'grass', count: 130, height: { least: 14, most: 26 } },
    { plant: 'boulder', count: 22, height: { least: 14, most: 34 }, room: 30 },
  ],
}
