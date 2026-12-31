import { FLORAS } from '../../nature/floras.mjs'
import { hills, blend, ridges, smooth } from '../land/land-noise.mjs'
import { MIDDLE } from '../land/land-place.mjs'
import type { LandPlace, TownLand } from '../land/town-land.types.mjs'

const DUNES = { size: 420, height: 34, fall: 14, stretch: 0.45 }
const CANYON = { from: 400, until: 900, size: 520, sway: 260 }
const MESAS = { from: 3150, until: 3330, size: 330, seed: 300 }
const TABLES = { height: 330, steps: 4, edge: 0.7 }
const GAPS = { least: 0.5, most: 0.6 }
const TALL = { size: 900, least: 0.35 }

function steppedRock(share: number): number {
  const level = share * TABLES.steps
  const step = Math.floor(level)
  const rise = step + smooth(TABLES.edge, 1, level - step)

  return (rise / TABLES.steps) * TABLES.height
}

function canyon({ across, along }: LandPlace): number {
  const dunes = ridges(across, along * DUNES.stretch, DUNES.size) * DUNES.height
  const rough = hills(across, along, CANYON.size)
  const aside = Math.abs(across - MIDDLE) + (rough - 1 / 2) * CANYON.sway
  const wall = smooth(CANYON.from, CANYON.until, aside)
  const block = hills(across + MESAS.seed, along, MESAS.size)
  const back = smooth(MESAS.from, MESAS.until, along)
  const mesa = back * smooth(GAPS.least, GAPS.most, block)
  const tall = TALL.least + hills(along, across, TALL.size)
  const rock = steppedRock(Math.max(wall, mesa)) * Math.min(1, tall)

  return blend(dunes - DUNES.fall, rock, smooth(0, 1 / TABLES.steps, rock))
}

export const STRONGHOLD_LAND: TownLand = {
  ground: {
    form: canyon,
    paint: {
      lower: [0.62, 0.42, 0.24],
      upper: [0.74, 0.55, 0.32],
      cliff: [0.66, 0.35, 0.21],
      crest: [0.7, 0.47, 0.28],
      path: [0.8, 0.66, 0.44],
      crestFrom: 150,
      bands: 1,
      cracks: 0.35,
    },
    paths: [
      ['fort', 'villageHall'],
      ['villageHall', 'dwellingLvl3'],
      ['dwellingLvl3', 'marketplace'],
    ],
  },
  flora: { ...FLORAS.sand, rock: [0.78, 0.5, 0.33] },
  cover: { colour: [0.6, 0.42, 0.25], share: 0.5 },
  stands: [
    { plant: 'crag', count: 7, height: { least: 90, most: 170 }, room: 210 },
    { plant: 'cactus', count: 40, height: { least: 50, most: 112 }, room: 60 },
    { plant: 'palm', count: 10, height: { least: 100, most: 160 }, room: 80 },
    { plant: 'boulder', count: 54, height: { least: 14, most: 44 }, room: 36 },
    { plant: 'bush', count: 22, height: { least: 16, most: 30 }, room: 40 },
    { plant: 'grass', count: 80, height: { least: 12, most: 24 } },
  ],
}
