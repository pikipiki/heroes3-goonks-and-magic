import { CASTLE_WINDOWS } from './castle-windows.mjs'
import type { TownScenery } from '../../contracts/town.types.mjs'

const TAVERN = { middle: 96, foot: 1167, scale: 2.0885 }

export const CASTLE_SCENERY: TownScenery = {
  sites: {
    dwellingLvl7: {
      middle: 188,
      foot: 14,
      distanceFoot: 284,
      scale: 1.5526,
      kind: 'gate',
    },
    fort: { middle: 633, foot: 149, distanceFoot: 365, scale: 1.6983 },
    special1: { middle: 963, foot: 423, scale: 2.1558 },
    dwellingLvl4: { middle: 241, foot: 330, scale: 2.113 },
    dwellingLvl3: { middle: 84, foot: 400, scale: 1.8095 },
    dwellingLvl1: { middle: 369, foot: 425, scale: 1.6356 },
    dwellingLvl2: { middle: 569, foot: 460, scale: 2.0227 },
    dwellingLvl8: { middle: 330, foot: 1010, scale: 1.4 },
    special2: { middle: 180, foot: 644, scale: 2.0843 },
    villageHall: { middle: 760, foot: 760, scale: 1.8872 },
    dwellingLvl6: { middle: 228, foot: 815, scale: 1.4175 },
    grail: { middle: 586, foot: 1129, scale: 1.5929 },
    shipyard: { middle: 917, foot: 1317, scale: 1.7929 },
    resourceSilo: { middle: 453, foot: 1149, scale: 2.1287 },
    mageGuild1: { middle: 933, foot: 1106, scale: 1.9058, kind: 'guild' },
    tavern: TAVERN,
    special3: TAVERN,
    dwellingLvl5: { middle: 802, foot: 1258, scale: 1.9409 },
    blacksmith: { middle: 241, foot: 1336, scale: 1.9297 },
    marketplace: { middle: 526, foot: 1418, scale: 1.3685 },
  },
  windows: CASTLE_WINDOWS,
  lamps: {
    villageHall: { x: 0.75, y: 0.2, reach: 240 },
    tavern: { x: 0.4, y: 0.25, reach: 190 },
    blacksmith: { x: 0.4, y: 0.1, reach: 210 },
    fort: { x: 0.34, y: 0.1, reach: 170 },
    marketplace: { x: 0.3, y: 0.3, reach: 200 },
    mageGuild1: { x: 0.5, y: 0.07, reach: 170 },
  },
  smoke: {
    tavern: { x: 0.12, y: 0.98 },
    special3: { x: 0.12, y: 0.98 },
    blacksmith: { x: 0.84, y: 0.98 },
  },
}
