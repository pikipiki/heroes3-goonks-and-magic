import type { PictureArea } from '../../../src/browser/relief/contracts/relief.types.mts'
import type {
  ShownBuilding,
  TownScenery,
  TownSheet,
} from '../../../src/browser/relief/contracts/town.types.mts'

const TAVERN_SITE = { middle: 96, foot: 1167, scale: 2 }

export const SCENERY: TownScenery = {
  sites: {
    dwellingLvl7: {
      middle: 188,
      foot: 14,
      distanceFoot: 284,
      scale: 1.55,
      kind: 'gate',
    },
    fort: { middle: 633, foot: 149, distanceFoot: 365, scale: 1.7 },
    villageHall: { middle: 760, foot: 760, scale: 1.9 },
    grail: { middle: 586, foot: 1129, scale: 1.6 },
    tavern: TAVERN_SITE,
  },
  windows: {
    capitol: { glass: 'M1 1L2 2L3 1ZM5 1L6 2L7 1Z', lamp: 'M9 1L9 2L8 1Z' },
  },
  lamps: {
    villageHall: { x: 0.75, y: 0.2, reach: 240 },
    tavern: { x: 0.4, y: 0.25, reach: 190 },
  },
  smoke: { tavern: { x: 0.12, y: 0.98 } },
}

export const FORT: ShownBuilding = { id: 9, site: 'fort', artKey: 'castle' }
export const HALL: ShownBuilding = {
  id: 13,
  site: 'villageHall',
  artKey: 'capitol',
}
export const TAVERN: ShownBuilding = { id: 5, site: 'tavern', artKey: 'tavern' }
export const GATE: ShownBuilding = {
  id: 43,
  site: 'dwellingLvl7',
  artKey: 'dwellingUpLvl7',
}

export const AREAS: Readonly<Record<string, PictureArea>> = {
  cliff: { x: 0, y: 0, w: 516, h: 312 },
  castle: { x: 520, y: 0, w: 205, h: 153 },
  capitol: { x: 0, y: 320, w: 208, h: 179 },
  tavern: { x: 220, y: 320, w: 73, h: 118 },
  dwellingUpLvl7: { x: 300, y: 320, w: 192, h: 82 },
}

export const SHEET: TownSheet = { width: 512, height: 512, areas: AREAS }
