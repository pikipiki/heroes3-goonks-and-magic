import { FLORAS } from '../../nature/floras.mjs'
import { hills, ridges, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const MOUNDS = { size: 260, height: 64, fall: 26 }
const CRAGS = { from: 360, until: 640, size: 300, height: 360, sharpness: 1.6 }
const HORNS = {
  from: 3250,
  until: 3900,
  size: 520,
  height: 620,
  sharpness: 3,
}
const MARSH = { size: 620, from: 0.62, until: 0.8, depth: 46, seed: 77 }

function graveHills({ across, along }: LandPlace): number {
  const mounds = hills(across, along, MOUNDS.size) * MOUNDS.height
  const side = smooth(CRAGS.from, CRAGS.until, Math.abs(across - MIDDLE))
  const crags = ridges(across, along, CRAGS.size) ** CRAGS.sharpness
  const back = smooth(HORNS.from, HORNS.until, along)
  const horns = ridges(across, along, HORNS.size) ** HORNS.sharpness
  const hollow = hills(across + MARSH.seed, along, MARSH.size)
  const marsh = smooth(MARSH.from, MARSH.until, hollow) * MARSH.depth
  const land = mounds - MOUNDS.fall - marsh

  return land + side * crags * CRAGS.height + back * horns * HORNS.height
}

export const NECROPOLIS_LAND: TownLand = {
  ground: {
    form: graveHills,
    paint: {
      lower: [0.26, 0.27, 0.27],
      upper: [0.38, 0.38, 0.34],
      cliff: [0.29, 0.28, 0.34],
      crest: [0.34, 0.33, 0.4],
      path: [0.5, 0.48, 0.42],
      crestFrom: 300,
      bands: 0.15,
      cracks: 0.6,
    },
    liquid: { kind: 'water', rise: -20, colour: [0.2, 0.36, 0.24] },
    paths: [
      ['fort', 'villageHall'],
      ['fort', 'tavern'],
      ['dwellingLvl5', 'dwellingLvl3'],
      ['dwellingLvl3', 'marketplace'],
    ],
  },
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
      count: 30,
      height: { least: 170, most: 290 },
      edge: 330,
      room: 100,
    },
    { plant: 'bareOak', count: 26, height: { least: 80, most: 150 }, room: 90 },
    { plant: 'grave', count: 110, height: { least: 16, most: 32 }, room: 26 },
    {
      plant: 'spire',
      count: 16,
      height: { least: 120, most: 260 },
      edge: 380,
      farthest: 3600,
      room: 120,
    },
    { plant: 'boulder', count: 26, height: { least: 12, most: 32 }, room: 30 },
    { plant: 'grass', count: 90, height: { least: 12, most: 24 } },
  ],
}
