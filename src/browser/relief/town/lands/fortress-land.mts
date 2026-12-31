import { FLORAS } from '../../nature/floras.mjs'
import { hills, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const MARSH = { size: 300, height: 74, fall: 48 }
const BANKS = { from: 430, until: 800, height: 60 }
const BACK = { from: 3500, until: 4700, height: 90, size: 700 }

function marsh({ across, along }: LandPlace): number {
  const islands = hills(across, along, MARSH.size) * MARSH.height - MARSH.fall
  const bank = smooth(BANKS.from, BANKS.until, Math.abs(across - MIDDLE))
  const back = smooth(BACK.from, BACK.until, along)
  const shore = hills(across, along, BACK.size) * BACK.height

  return islands + bank * BANKS.height + back * shore
}

export const FORTRESS_LAND: TownLand = {
  ground: {
    form: marsh,
    paint: {
      lower: [0.3, 0.36, 0.16],
      upper: [0.43, 0.47, 0.21],
      cliff: [0.32, 0.27, 0.18],
      crest: [0.33, 0.38, 0.2],
      path: [0.45, 0.37, 0.24],
      crestFrom: 300,
      bands: 0.1,
      cracks: 0.1,
    },
    liquid: { kind: 'water', rise: -7, colour: [0.17, 0.27, 0.17] },
    paths: [
      ['fort', 'villageHall'],
      ['dwellingLvl5', 'dwellingLvl3'],
      ['special1', 'marketplace'],
    ],
  },
  flora: FLORAS.swamp,
  cover: { colour: [0.24, 0.31, 0.13], share: 0.8 },
  stands: [
    {
      plant: 'willow',
      count: 60,
      height: { least: 200, most: 330 },
      edge: 300,
      room: 90,
    },
    { plant: 'willow', count: 50, height: { least: 90, most: 160 }, room: 90 },
    {
      plant: 'oak',
      count: 46,
      height: { least: 200, most: 320 },
      nearest: 3100,
      farthest: 4300,
      room: 60,
    },
    {
      plant: 'reeds',
      count: 230,
      height: { least: 26, most: 58 },
      isWet: true,
    },
    { plant: 'bush', count: 34, height: { least: 22, most: 40 }, room: 40 },
    { plant: 'grass', count: 120, height: { least: 14, most: 28 } },
    { plant: 'boulder', count: 16, height: { least: 12, most: 28 } },
  ],
}
