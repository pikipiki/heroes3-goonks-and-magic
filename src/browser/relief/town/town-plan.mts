import { distanceAt, EYE_HEIGHT, placeInTown } from './town-space.mjs'
import type { PictureAreas } from './town-plan.types.mjs'
import type {
  Lamp,
  PictureArea,
  ScreenPoint,
  Vector,
} from '../contracts/relief.types.mjs'
import type {
  ShownBuilding,
  TownItem,
  TownScenery,
  TownSite,
} from '../contracts/town.types.mjs'

const CLIFF_SITE: TownSite = {
  middle: 629,
  foot: 389,
  distanceFoot: 364,
  scale: 1,
  kind: 'landscape',
}
const LAMP_ADVANCE = 30
const LAMP_COLOUR: Vector = [2.7, 1.25, 0.35]

const CLIFF_NAME = 'cliff'
const EIGHTH_UPGRADE = 'dwellingUpLvl8'
const EIGHTH_DWELLING = 'dwellingLvl8'

function itemAt(
  building: Omit<ShownBuilding, 'id'> & Partial<ShownBuilding>,
  { middle, foot, distanceFoot = foot, scale, kind = 'building' }: TownSite,
  area: PictureArea,
): TownItem {
  const distance = distanceAt(distanceFoot)
  const enlargement = distance / EYE_HEIGHT
  const shownScale = scale * enlargement
  const place = placeInTown({ x: middle, y: foot }, distance)

  return {
    id: building.id,
    site: building.site,
    kind,
    name: building.artKey,
    picture: 'town',
    place,
    scale: shownScale,
    area,
    mirrored: false,
    opacity: 1,
    outline: 0,
  }
}

export function byDistance(first: TownItem, second: TownItem): number {
  return second.place[2] - first.place[2]
}

export function placeBuilding(
  building: ShownBuilding,
  { sites }: TownScenery,
  areas: PictureAreas,
): TownItem | undefined {
  const site = sites[building.site]
  const { artKey } = building
  const area =
    areas[artKey] ?? areas[artKey.replace(EIGHTH_UPGRADE, EIGHTH_DWELLING)]

  return site && area && itemAt(building, site, area)
}

export function planTown(
  buildings: readonly ShownBuilding[],
  scenery: TownScenery,
  areas: PictureAreas,
): readonly TownItem[] {
  const cliffArea = areas[CLIFF_NAME]
  const cliff = { site: CLIFF_NAME, artKey: CLIFF_NAME }
  const landscape = cliffArea && itemAt(cliff, CLIFF_SITE, cliffArea)
  const placed = buildings.map((building) =>
    placeBuilding(building, scenery, areas),
  )
  const shown = [landscape, ...placed].filter((place) => place !== undefined)

  return shown.sort(byDistance)
}

export function pointOn(
  { place, area, scale }: TownItem,
  share: ScreenPoint,
): Vector {
  const [across, upward, distance] = place
  const left = across - (area.w * scale) / 2

  return [
    left + share.x * area.w * scale,
    upward + share.y * area.h * scale,
    distance,
  ]
}

export function lampsOf(
  items: readonly TownItem[],
  { lamps }: TownScenery,
): readonly Lamp[] {
  return items.flatMap((building) => {
    const lamp = lamps[building.site]

    if (!lamp) {
      return []
    }

    const [across, upward, distance] = pointOn(building, lamp)
    const place: Vector = [across, upward, distance - LAMP_ADVANCE]
    const reach = (lamp.reach * distance) / EYE_HEIGHT

    return [{ place, reach, colour: LAMP_COLOUR }]
  })
}
