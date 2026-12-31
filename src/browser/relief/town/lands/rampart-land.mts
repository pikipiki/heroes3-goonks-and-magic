import { FLORAS } from '../../nature/floras.mjs'
import { hills, ridges, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const SIDES = { from: 330, until: 760, height: 210, size: 420 }
const ROLL = { size: 330, height: 46, fall: 16 }
const MOUNTAINS = { from: 3150, until: 4300, size: 900, height: 300 }
const RIVER = {
  middle: 300,
  swing: 13,
  length: 96,
  half: 10,
  bank: 50,
  depth: 48,
  source: 3500,
}
const BEND = { along: 2230, length: 520, reach: 135 }

function riverAt(along: number): number {
  const beyond = (along - BEND.along) / BEND.length
  const bend = Math.exp(-beyond * beyond) * BEND.reach
  const swing = Math.sin(along / RIVER.length) * RIVER.swing

  return RIVER.middle + swing - bend
}

function forestValley({ across, along }: LandPlace): number {
  const aside = Math.abs(across - MIDDLE)
  const slope = smooth(SIDES.from, SIDES.until, aside) * SIDES.height
  const roll = hills(across, along, ROLL.size) * ROLL.height - ROLL.fall
  const back = smooth(MOUNTAINS.from, MOUNTAINS.until, along)
  const mountains = ridges(across, along, MOUNTAINS.size) * MOUNTAINS.height
  const fromRiver = Math.abs(across - riverAt(along))
  const bank = 1 - smooth(RIVER.half, RIVER.bank, fromRiver)
  const flow = bank * (1 - smooth(RIVER.source, MOUNTAINS.until, along))
  const land = slope * hills(across, along, SIDES.size) + roll
  const height = land + back * mountains

  return height - flow * (height + RIVER.depth)
}

export const RAMPART_LAND: TownLand = {
  ground: {
    form: forestValley,
    paint: {
      lower: [0.27, 0.4, 0.15],
      upper: [0.44, 0.52, 0.2],
      cliff: [0.5, 0.49, 0.42],
      crest: [0.86, 0.9, 0.98],
      path: [0.62, 0.52, 0.34],
      crestFrom: 175,
      bands: 0.2,
      cracks: 0,
    },
    liquid: { kind: 'water', rise: -12, colour: [0.16, 0.38, 0.44] },
    paths: [
      ['fort', 'villageHall'],
      ['villageHall', 'dwellingLvl3'],
      ['dwellingLvl3', 'dwellingLvl1'],
      ['dwellingLvl1', 'marketplace'],
    ],
  },
  flora: FLORAS.grass,
  cover: { colour: [0.3, 0.42, 0.16], share: 0.8 },
  stands: [
    {
      plant: 'oak',
      count: 26,
      height: { least: 190, most: 300 },
      edge: 400,
      room: 90,
    },
    { plant: 'oak', count: 60, height: { least: 50, most: 96 }, room: 44 },
    {
      plant: 'fir',
      count: 230,
      height: { least: 130, most: 250 },
      nearest: 1500,
      farthest: 4500,
      edge: 120,
      room: 34,
    },
    { plant: 'oak', count: 90, height: { least: 80, most: 150 }, room: 60 },
    { plant: 'bush', count: 60, height: { least: 26, most: 48 }, room: 40 },
    { plant: 'boulder', count: 22, height: { least: 14, most: 34 } },
    { plant: 'grass', count: 170, height: { least: 14, most: 26 } },
    {
      plant: 'reeds',
      count: 60,
      height: { least: 26, most: 44 },
      isWet: true,
    },
  ],
}
