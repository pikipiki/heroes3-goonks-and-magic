import { blend, hills, smooth } from './land-noise.mjs'
import { footAt, MIDDLE } from './land-place.mjs'
import type {
  LandForm,
  LandPlace,
  LandSlopes,
  SiteBox,
} from './town-land.types.mjs'

const YARD = { margin: 4, flat: 0.85, fade: 1.3, depth: 0.5, least: 40 }
const VIEW = { margin: 30, slope: 1.6, room: 5 }
const SIDES = { from: 380, until: 760 }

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
  { size, height, sides, seed }: LandSlopes,
  sites: ReadonlyMap<string, SiteBox>,
): LandForm {
  const known = [...sites.values()]

  return (place) => {
    const { across, along } = place
    const roll = hills(across + seed, along, size)
    const side = smooth(SIDES.from, SIDES.until, Math.abs(across - MIDDLE))

    return riseWithSites(place, roll * (height + side * sides), known)
  }
}
