import { FLORAS } from '../../nature/floras.mjs'
import { hills, ridges, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const ROLL = { size: 460, height: 40, fall: 16 }
const SIDES = { from: 420, until: 820, height: 80 }
const PEAKS = { from: 3500, until: 4800, size: 760, height: 210 }
const RIVER = {
  middle: 670,
  slope: 0.42,
  swing: 34,
  length: 160,
  half: 34,
  bank: 88,
  depth: 40,
}

function riverAt(along: number): number {
  const swing = Math.sin(along / RIVER.length) * RIVER.swing

  return RIVER.middle + along * RIVER.slope + swing
}

function meadows({ across, along }: LandPlace): number {
  const roll = hills(across, along, ROLL.size)
  const side = smooth(SIDES.from, SIDES.until, Math.abs(across - MIDDLE))
  const back = smooth(PEAKS.from, PEAKS.until, along)
  const peaks = ridges(across, along, PEAKS.size) * PEAKS.height
  const fromRiver = Math.abs(across - riverAt(along))
  const bank = 1 - smooth(RIVER.half, RIVER.bank, fromRiver)
  const land = roll * (ROLL.height + side * SIDES.height) - ROLL.fall
  const height = land + back * peaks

  return height - bank * (height + RIVER.depth)
}

export const CASTLE_LAND: TownLand = {
  ground: {
    form: meadows,
    paint: {
      lower: [0.34, 0.45, 0.16],
      upper: [0.52, 0.55, 0.2],
      cliff: [0.56, 0.52, 0.45],
      crest: [0.84, 0.88, 0.96],
      path: [0.72, 0.6, 0.4],
      crestFrom: 105,
      bands: 0.2,
      cracks: 0,
    },
    liquid: { kind: 'water', rise: -13, colour: [0.16, 0.36, 0.52] },
    paths: [
      ['fort', 'dwellingLvl2'],
      ['dwellingLvl2', 'villageHall'],
      ['villageHall', 'resourceSilo'],
      ['resourceSilo', 'marketplace'],
      ['resourceSilo', 'tavern'],
      ['villageHall', 'special2'],
      ['dwellingLvl2', 'dwellingLvl4'],
      ['resourceSilo', 'dwellingLvl5'],
    ],
  },
  flora: FLORAS.grass,
  cover: { colour: [0.36, 0.46, 0.17], share: 0.8 },
  stands: [
    {
      plant: 'oak',
      count: 34,
      height: { least: 120, most: 210 },
      edge: 330,
      room: 80,
    },
    { plant: 'oak', count: 40, height: { least: 70, most: 120 }, room: 80 },
    {
      plant: 'fir',
      count: 40,
      height: { least: 80, most: 150 },
      nearest: 1900,
      farthest: 4000,
      room: 50,
    },
    { plant: 'bush', count: 50, height: { least: 22, most: 40 }, room: 40 },
    { plant: 'boulder', count: 18, height: { least: 12, most: 28 } },
    { plant: 'grass', count: 170, height: { least: 12, most: 24 } },
    { plant: 'reeds', count: 40, height: { least: 24, most: 40 }, isWet: true },
  ],
}
