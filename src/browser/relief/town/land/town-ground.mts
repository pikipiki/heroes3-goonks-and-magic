import { blend, smooth, landNoise } from './land-noise.mjs'
import { footAt } from './land-place.mjs'
import type {
  GroundAt,
  GroundPoint,
  LandPlace,
  SiteBox,
  TownGround,
  TownLane,
} from './town-land.types.mjs'

const YARD = { margin: 4, flat: 0.85, fade: 1.3, depth: 0.5, least: 40 }
const VIEW = { margin: 30, slope: 1.6, room: 5 }
const PATH = { reach: 70, bend: 60, size: 170, seed: 31 }
const DRY_DEPTH = -60

export function pathDistance(
  { across, along }: LandPlace,
  start: LandPlace,
  finish: LandPlace,
): number {
  const towardsAcross = finish.across - start.across
  const towardsAlong = finish.along - start.along
  const square = towardsAcross ** 2 + towardsAlong ** 2
  const fromAcross = across - start.across
  const fromAlong = along - start.along
  const reached = fromAcross * towardsAcross + fromAlong * towardsAlong
  const share = Math.min(1, Math.max(0, reached / square))
  const asideAcross = fromAcross - towardsAcross * share
  const asideAlong = fromAlong - towardsAlong * share

  return Math.sqrt(asideAcross * asideAcross + asideAlong * asideAlong)
}

function yardShare(place: LandPlace, site: SiteBox): number {
  const reach = Math.max(YARD.least, site.half + YARD.margin)
  const aside = (place.across - site.across) / reach
  const beyond = (place.along - site.along) / (reach * YARD.depth)
  const distance = Math.sqrt(aside * aside + beyond * beyond)

  return 1 - smooth(YARD.flat, YARD.fade, distance)
}

function highestBefore(place: LandPlace, foot: number, site: SiteBox): number {
  if (place.along >= site.along) {
    return Infinity
  }

  const aside = Math.abs(place.across - site.across) - site.half - VIEW.margin

  return foot - site.foot - VIEW.room + Math.max(0, aside) * VIEW.slope
}

function lanesOf(
  paths: TownGround['paths'],
  sites: ReadonlyMap<string, SiteBox>,
): readonly TownLane[] {
  return paths.flatMap(([from, until]) => {
    const start = sites.get(from)
    const finish = sites.get(until)
    const hasBoth = start !== undefined && finish !== undefined

    return hasBoth ? [{ start, finish }] : []
  })
}

function pathwayAt(
  { across, along }: LandPlace,
  lanes: readonly TownLane[],
): number {
  const bend = landNoise(across / PATH.size, along / PATH.size + PATH.seed)
  const bent = { across: across + (bend - 1 / 2) * PATH.bend * 2, along }
  let nearest = PATH.reach

  for (const { start, finish } of lanes) {
    nearest = Math.min(nearest, pathDistance(bent, start, finish))
  }

  return 1 - nearest / PATH.reach
}

function riseWithSites(
  place: LandPlace,
  natural: number,
  sites: readonly SiteBox[],
): number {
  const foot = footAt(place.along)
  let rise = natural

  for (const site of sites) {
    rise = Math.min(rise, highestBefore(place, foot, site))
  }

  for (const site of sites) {
    const share = yardShare(place, site)

    if (share > 0) {
      rise = blend(rise, site.rise, share)
    }
  }

  return rise
}

export function createGroundAt(
  { form, liquid, paths }: TownGround,
  sites: ReadonlyMap<string, SiteBox>,
): GroundAt {
  const known = [...sites.values()]
  const lanes = lanesOf(paths, sites)
  const level = liquid?.rise ?? -Infinity

  return (place): GroundPoint => {
    const natural = riseWithSites(place, form(place), known)
    const depth = liquid ? level - natural : DRY_DEPTH
    const rise = Math.max(natural, level)
    const pathway = pathwayAt(place, lanes)

    return { rise, depth, pathway }
  }
}
