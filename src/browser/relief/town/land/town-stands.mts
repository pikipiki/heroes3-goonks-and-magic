import { createChance, FULL_TURN } from '../../nature/seeded-chance.mjs'
import { EYE_HEIGHT } from '../town-space.mjs'
import { awayAt, footAt, placeOnLand } from './land-place.mjs'
import { PLANT_FORMS } from './plant-forms.mjs'
import type { Chance } from '../../nature/nature.types.mjs'
import type {
  GroundAt,
  LandPlace,
  ShownPlant,
  SiteBox,
  StandingPlant,
  TakenPlace,
  TownIslet,
  TownLand,
  TownPlant,
  TownStand,
} from './town-land.types.mjs'

const SEED = 9281
const TRIES = 14
const WIDTH = { from: -240, until: 1264 }
const LENGTH = { from: -40, until: 3300 }
const MIDDLE = 512
const FAR_FALL = 3400
const VARIANTS = 2
const STEEP = { step: 16, most: 20 }
const ROOM_AHEAD = 5
const NO_ROOF = { least: 0, most: 0 }
const YARD_DEPTH = 0.8
const SHORE = { dry: -26, wet: 9 }
const STRETCH = { least: 0.88, most: 1.16 }
const TINT = { least: 0.82, most: 1.12 }
const ROCKS: ReadonlySet<TownPlant> = new Set([
  'boulder',
  'crag',
  'spire',
  'crystals',
])
const ISLET = {
  roof: 0.14,
  under: -0.85,
  trees: 4,
  spread: 0.55,
  tree: 0.62,
  bush: 0.24,
}

function stand(
  chance: Chance,
  { plant, across, along, rise, shown, stretch }: ShownPlant,
): StandingPlant {
  const { height } = PLANT_FORMS[plant]
  const variant = Math.floor(chance(0, VARIANTS))
  const place = placeOnLand({ across, along }, rise)
  const scale = (shown * awayAt(along)) / EYE_HEIGHT / height
  const usual = chance(STRETCH.least, STRETCH.most)
  const shownStretch = stretch ?? usual
  const turn = chance(0, FULL_TURN)
  const tint = chance(TINT.least, TINT.most)

  return { plant, variant, place, scale, stretch: shownStretch, turn, tint }
}

export function hidesBuilding(
  { plant, across, along, rise, shown }: ShownPlant,
  sites: readonly SiteBox[],
): boolean {
  const { height, breadth } = PLANT_FORMS[plant]
  const half = (shown * breadth) / height / 2
  const upper = footAt(along) - rise - shown

  return sites.some((site) => {
    const isBeside = Math.abs(across - site.across) > half + site.half
    const isOnYard = Math.abs(along - site.along) < site.half * YARD_DEPTH
    const isAhead = along < site.along && upper < site.foot + ROOM_AHEAD
    const isInTheWay = isOnYard || isAhead

    return isInTheWay && !isBeside
  })
}

function nearnessAt({ along }: LandPlace): number {
  return Math.exp(-Math.max(0, along) / FAR_FALL)
}

function spotFor(chance: Chance, wanted: TownStand): LandPlace {
  const { nearest = LENGTH.from, farthest = LENGTH.until, edge = 0 } = wanted
  const across = chance(WIDTH.from, WIDTH.until)
  const along = chance(nearest, farthest)
  const isInside = Math.abs(across - MIDDLE) < edge
  const outward = across < MIDDLE ? WIDTH.from : WIDTH.until
  const limit = across < MIDDLE ? MIDDLE - edge : MIDDLE + edge
  const moved = isInside ? chance(limit, outward) : across

  return { across: moved, along }
}

function isFree(
  { across, along }: LandPlace,
  room: number,
  taken: readonly TakenPlace[],
): boolean {
  return taken.every((other) => {
    const aside = Math.hypot(other.across - across, other.along - along)

    return aside > (other.room + room) / 2
  })
}

function isFit(
  { plant, isWet = false }: TownStand,
  place: LandPlace,
  groundAt: GroundAt,
): boolean {
  const { depth, rise, pathway } = groundAt(place)

  if (isWet) {
    return depth > SHORE.dry && depth < SHORE.wet
  }

  if (depth > -SHORE.wet || pathway > 1 / 2) {
    return false
  }

  const across = place.across + STEEP.step
  const beside = groundAt({ ...place, across })

  return ROCKS.has(plant) || Math.abs(beside.rise - rise) < STEEP.most
}

function hangOne(chance: Chance, wanted: TownStand): StandingPlant {
  const { plant, height, hangs = NO_ROOF } = wanted
  const place = spotFor(chance, wanted)
  const upper = chance(hangs.least, hangs.most)
  const rise = footAt(place.along) - upper
  const shown = chance(height.least, height.most) * nearnessAt(place)

  return stand(chance, { ...place, plant, rise, shown, stretch: -1 })
}

export function standsOnLand(
  { stands: wantedStands }: TownLand,
  groundAt: GroundAt,
  sites: readonly SiteBox[],
  share: number,
): readonly StandingPlant[] {
  const chance = createChance(SEED)
  const stands: StandingPlant[] = []
  const taken: TakenPlace[] = []

  function plantOne(wanted: TownStand): void {
    const { plant, height, room = 0 } = wanted

    for (let index = 0; index < TRIES; index += 1) {
      const place = spotFor(chance, wanted)
      const nearness = nearnessAt(place)
      const shown = chance(height.least, height.most) * nearness
      const ownRoom = room * nearness
      const { rise } = groundAt(place)
      const standing = { ...place, plant, rise, shown }
      const hasRoom = isFree(place, ownRoom, taken)
      const isWelcome = hasRoom && isFit(wanted, place, groundAt)

      if (isWelcome && !hidesBuilding(standing, sites)) {
        stands.push(stand(chance, standing))
        taken.push({ ...place, room: ownRoom })

        return
      }
    }
  }

  for (const wanted of wantedStands) {
    for (let index = 0; index < Math.round(wanted.count * share); index += 1) {
      if (wanted.hangs) {
        stands.push(hangOne(chance, wanted))
      } else {
        plantOne(wanted)
      }
    }
  }

  return stands
}

export function standsOnIslets(
  islets: readonly TownIslet[],
): readonly StandingPlant[] {
  const chance = createChance(SEED)

  return islets.flatMap(({ across, along, rise, breadth }) => {
    const { crag } = PLANT_FORMS
    const shown = (breadth * crag.height) / crag.breadth
    const rock = {
      plant: 'crag',
      across,
      along,
      rise,
      shown,
    } satisfies ShownPlant
    const roof = stand(chance, { ...rock, stretch: ISLET.roof })
    const under = stand(chance, { ...rock, stretch: ISLET.under })
    const trees = Array.from({ length: ISLET.trees }, (_tree, index) => {
      const aside = chance(-ISLET.spread, ISLET.spread) * breadth * (1 / 2)
      const plant: TownPlant = index % 2 === 0 ? 'fir' : 'bush'
      const share = index % 2 === 0 ? ISLET.tree : ISLET.bush

      return stand(chance, {
        plant,
        across: across + aside,
        along,
        rise: rise + shown * ISLET.roof * (1 / 2),
        shown: breadth * share * chance(STRETCH.least, STRETCH.most),
      })
    })

    return [roof, under, ...trees]
  })
}
