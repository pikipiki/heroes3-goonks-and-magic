import { FULL_TURN } from '../nature/seeded-chance.mjs'
import { createLandPen } from '../nature/land-pen.mjs'
import { packLand } from '../nature/land-pack.mjs'
import { FLORAS } from '../nature/floras.mjs'
import { drawGrass } from '../nature/low-plants.mjs'
import { LAND_COUNTS } from './land-counts.mjs'
import { PLANTERS, within } from './land-planters.mjs'
import type { Chance, LandMesh, LandSpot } from '../nature/nature.types.mjs'
import type { LandChoice, LandRing, PlantName } from './battle-land.types.mjs'
import type { PictureArea } from '../contracts/relief.types.mjs'

const SEED = 4898
const CENTRE = { across: 355, away: 322 }
const REACH = { across: 400, away: 330 }
const TRIES = 40
const NEARNESS = 1.25
const HALF_VIEW = 1.9
const WIDE_VIEW = -Math.PI / 2
const ROOM_SHARE = 0.5
const FORT_AREA: PictureArea = { x: 400, y: -110, w: 830, h: 860 }
const RINGS: readonly (readonly [PlantName, LandRing])[] = [
  ['cliffs', { nearest: 1.95, farthest: 2.9, room: 260 }],
  ['oaks', { nearest: 1.42, farthest: 2.75, room: 104 }],
  ['willows', { nearest: 1.42, farthest: 2.75, room: 104 }],
  ['bareOaks', { nearest: 1.42, farthest: 2.75, room: 104 }],
  ['firs', { nearest: 1.42, farthest: 2.75, room: 104 }],
  ['palms', { nearest: 1.42, farthest: 2.75, room: 104 }],
  ['peaks', { nearest: 1.3, farthest: 2.6, room: 60 }],
  ['crystals', { nearest: 1.2, farthest: 2.2, room: 44 }],
  ['mushrooms', { nearest: 1.25, farthest: 2.1, room: 60 }],
  ['cacti', { nearest: 1.22, farthest: 2.2, room: 60 }],
  ['boulders', { nearest: 1.2, farthest: 2.3, room: 60 }],
  ['bushes', { nearest: 1.18, farthest: 2.1, room: 56 }],
]
const GRASS_RING: LandRing = { nearest: 1.02, farthest: 2.1, room: 0 }
const REED_RING: LandRing = { nearest: 1.08, farthest: 1.9, room: 0 }
const INNER_RING: LandRing = { nearest: 0, farthest: 1.05, room: 0 }
const INNER_GRASS = { every: 3, least: 8, most: 15 }
const OUTER_GRASS = { least: 14, most: 34 }
const REED_HEIGHT = { least: 38, most: 74 }

function spotIn(
  chance: Chance,
  { nearest, farthest }: LandRing,
  nearness: number,
  turn: number,
): LandSpot {
  const reach = nearest + (farthest - nearest) * chance() ** nearness
  const across = CENTRE.across + Math.cos(turn) * REACH.across * reach
  const away = CENTRE.away + Math.sin(turn) * REACH.away * reach

  return { across, away }
}

function isInFort({ across, away }: LandSpot): boolean {
  const { x: left, y: upper, w: width, h: height } = FORT_AREA
  const isAcross = across > left && across < left + width
  const isAway = away > upper && away < upper + height

  return isAcross && isAway
}

export function createBattleLand({
  kind,
  isSiege,
  isWide,
  share,
}: LandChoice): LandMesh {
  const brush = createLandPen(SEED)
  const { chance } = brush
  const flora = FLORAS[kind]
  const counts = LAND_COUNTS[kind]
  const taken: (LandSpot & { readonly room: number })[] = []

  function plantSpot(ring: LandRing): LandSpot {
    const middle = isWide ? WIDE_VIEW : 0
    const turn = middle + chance(-HALF_VIEW, HALF_VIEW)

    return spotIn(chance, ring, NEARNESS, turn)
  }

  function isFree(spot: LandSpot, room: number): boolean {
    if (isSiege && isInFort(spot)) {
      return false
    }

    return taken.every((other) => {
      const across = other.across - spot.across
      const away = other.away - spot.away

      return Math.hypot(across, away) > (other.room + room) * ROOM_SHARE
    })
  }

  function plant(
    count: number,
    ring: LandRing,
    draw: (spot: LandSpot) => void,
  ): void {
    for (let index = 0; index < Math.round(count * share); index += 1) {
      let tries = TRIES
      let spot = plantSpot(ring)

      while (tries > 0 && !isFree(spot, ring.room)) {
        spot = plantSpot(ring)
        tries -= 1
      }

      if (tries > 0) {
        taken.push({ ...spot, room: ring.room })
        draw(spot)
      }
    }
  }

  function sprinkle(
    count: number,
    ring: LandRing,
    draw: (spot: LandSpot) => void,
  ): void {
    for (let index = 0; index < Math.round(count * share); index += 1) {
      const spot = spotIn(chance, ring, 1 / 2, chance(0, FULL_TURN))

      if (!isSiege || !isInFort(spot)) {
        draw(spot)
      }
    }
  }

  for (const [name, ring] of RINGS) {
    plant(counts[name] ?? 0, ring, (spot) => {
      PLANTERS[name](brush, spot, flora)
    })
  }

  const grass = counts.grass ?? 0

  const innerGrass = isWide ? 0 : grass / INNER_GRASS.every

  sprinkle(innerGrass, INNER_RING, (spot) => {
    drawGrass(brush, spot, within(chance, INNER_GRASS), flora)
  })
  sprinkle(grass, GRASS_RING, (spot) => {
    drawGrass(brush, spot, within(chance, OUTER_GRASS), flora)
  })
  sprinkle(counts.reeds ?? 0, REED_RING, (spot) => {
    drawGrass(brush, spot, within(chance, REED_HEIGHT), flora, 'reed')
  })

  return packLand(brush)
}
