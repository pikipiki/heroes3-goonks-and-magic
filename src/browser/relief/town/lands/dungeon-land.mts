import { FLORAS } from '../../nature/floras.mjs'
import { hills, ridges, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const FLOOR = { size: 300, height: 44, fall: 18 }
const WALLS = {
  from: 440,
  until: 640,
  farFrom: 470,
  size: 360,
  height: 900,
  least: 0.5,
}
const DEPTHS = { from: 3400, until: 3900, height: 300, size: 420 }
const LAKE = { across: 560, along: 2280, reach: 330, length: 150, depth: 70 }
const STREAM = { size: 700, from: 0.8, depth: 60, seed: 240 }

function lakeAt({ across, along }: LandPlace): number {
  const aside = (across - LAKE.across) / LAKE.reach
  const beyond = (along - LAKE.along) / LAKE.length

  return (1 - smooth(1 / 2, 1, Math.hypot(aside, beyond))) * LAKE.depth
}

function cavern(place: LandPlace): number {
  const { across, along } = place
  const bumps = hills(across, along, FLOOR.size) * FLOOR.height
  const wall = smooth(WALLS.from, WALLS.until, Math.abs(across - MIDDLE))
  const rough = WALLS.least + ridges(across, along, WALLS.size) / 2
  const back = smooth(DEPTHS.from, DEPTHS.until, along)
  const columns = ridges(across, along, DEPTHS.size) ** 2 * DEPTHS.height
  const channel = ridges(across + STREAM.seed, along, STREAM.size)
  const stream = smooth(STREAM.from, 1, channel) * STREAM.depth
  const floor = bumps - FLOOR.fall - lakeAt(place) - stream

  return floor + wall * rough * WALLS.height + back * columns
}

export const DUNGEON_LAND: TownLand = {
  ground: {
    form: cavern,
    paint: {
      lower: [0.27, 0.2, 0.31],
      upper: [0.39, 0.29, 0.4],
      cliff: [0.35, 0.26, 0.38],
      crest: [0.3, 0.2, 0.36],
      path: [0.52, 0.42, 0.46],
      crestFrom: 380,
      bands: 0.5,
      cracks: 0.6,
    },
    liquid: { kind: 'water', rise: -22, colour: [0.1, 0.42, 0.5] },
    paths: [
      ['fort', 'villageHall'],
      ['villageHall', 'dwellingLvl3'],
      ['dwellingLvl3', 'marketplace'],
    ],
  },
  flora: {
    ...FLORAS.cave,
    rock: [0.46, 0.35, 0.5],
    crystal: [0.74, 0.3, 0.98],
    cap: [0.3, 0.72, 0.78],
  },
  cover: { colour: [0.24, 0.17, 0.28], share: 0.4 },
  stands: [
    {
      plant: 'spire',
      count: 24,
      height: { least: 260, most: 560 },
      hangs: { least: -700, most: -560 },
      nearest: 1200,
      farthest: 2600,
    },
    {
      plant: 'spire',
      count: 40,
      height: { least: 420, most: 900 },
      hangs: { least: -720, most: -520 },
      nearest: 2600,
      farthest: 5200,
    },
    {
      plant: 'spire',
      count: 26,
      height: { least: 90, most: 220 },
      edge: 360,
      farthest: 3900,
      room: 60,
    },
    {
      plant: 'mushroom',
      count: 34,
      height: { least: 44, most: 120 },
      room: 60,
    },
    {
      plant: 'crystals',
      count: 46,
      height: { least: 40, most: 120 },
      room: 50,
    },
    { plant: 'boulder', count: 34, height: { least: 14, most: 36 }, room: 30 },
  ],
}
