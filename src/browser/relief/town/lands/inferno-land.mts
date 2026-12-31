import { FLORAS } from '../../nature/floras.mjs'
import { hills, ridges, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const PLATES = { size: 400, from: 0.52, until: 0.8, depth: 78, seed: 410 }
const CRUST = { size: 190, height: 30 }
const VOLCANO = {
  across: 770,
  along: 4050,
  reach: 520,
  length: 1000,
  height: 520,
  crater: 0.13,
  sharpness: 1.5,
  hollow: 900,
}
const WALLS = { from: 420, until: 780, size: 430, height: 330 }
const BACK = { from: 3300, until: 4600, size: 800, height: 150 }

function volcanoAt({ across, along }: LandPlace): number {
  const aside = (across - VOLCANO.across) / VOLCANO.reach
  const beyond = (along - VOLCANO.along) / VOLCANO.length
  const distance = Math.hypot(aside, beyond)
  const cone = Math.max(0, 1 - distance) ** VOLCANO.sharpness * VOLCANO.height
  const hollow = Math.max(0, VOLCANO.crater - distance) * VOLCANO.hollow

  return cone - hollow
}

function lavaPlates(place: LandPlace): number {
  const { across, along } = place
  const cracks = ridges(across + PLATES.seed, along, PLATES.size)
  const fissure = smooth(PLATES.from, PLATES.until, cracks) * PLATES.depth
  const crust = hills(across, along, CRUST.size) * CRUST.height
  const wall = smooth(WALLS.from, WALLS.until, Math.abs(across - MIDDLE))
  const crags = ridges(across, along, WALLS.size) * WALLS.height
  const back = smooth(BACK.from, BACK.until, along)
  const range = ridges(across, along, BACK.size) * BACK.height

  return crust - fissure + wall * crags + back * range + volcanoAt(place)
}

export const INFERNO_LAND: TownLand = {
  ground: {
    form: lavaPlates,
    paint: {
      lower: [0.23, 0.17, 0.17],
      upper: [0.33, 0.22, 0.2],
      cliff: [0.34, 0.24, 0.23],
      crest: [0.36, 0.2, 0.17],
      path: [0.52, 0.36, 0.27],
      crestFrom: 330,
      bands: 0.4,
      cracks: 0.9,
    },
    liquid: { kind: 'lava', rise: -13, colour: [1, 0.4, 0.1] },
    paths: [
      ['fort', 'villageHall'],
      ['villageHall', 'dwellingLvl3'],
      ['dwellingLvl3', 'marketplace'],
    ],
  },
  flora: FLORAS.lava,
  cover: { colour: [0.2, 0.17, 0.17], share: 0.5 },
  stands: [
    {
      plant: 'spire',
      count: 34,
      height: { least: 110, most: 260 },
      edge: 390,
      farthest: 3700,
      room: 70,
    },
    { plant: 'spire', count: 40, height: { least: 30, most: 80 }, room: 40 },
    { plant: 'boulder', count: 50, height: { least: 14, most: 42 }, room: 30 },
    { plant: 'bareOak', count: 16, height: { least: 70, most: 130 }, room: 90 },
    { plant: 'crystals', count: 12, height: { least: 30, most: 64 }, room: 90 },
  ],
}
