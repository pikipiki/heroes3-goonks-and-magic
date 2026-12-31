import type { TownSheet } from '../../contracts/town.types.mjs'

const HEIGHT = 1152

const AREAS: TownSheet['areas'] = {
  blacksmith: { x: 4, y: 900, w: 156, h: 111 },
  capitol: { x: 4, y: 565, w: 238, h: 184 },
  castle: { x: 4, y: 4, w: 376, h: 304 },
  citadel: { x: 388, y: 4, w: 338, h: 273 },
  cityHall: { x: 4, y: 565, w: 238, h: 184 },
  dwellingLvl1: { x: 538, y: 757, w: 178, h: 114 },
  dwellingLvl2: { x: 168, y: 900, w: 188, h: 109 },
  dwellingLvl3: { x: 364, y: 900, w: 200, h: 98 },
  dwellingLvl4: { x: 212, y: 757, w: 184, h: 127 },
  dwellingLvl5: { x: 4, y: 757, w: 200, h: 135 },
  dwellingLvl6: { x: 530, y: 316, w: 269, h: 188 },
  dwellingLvl7: { x: 250, y: 565, w: 180, h: 183 },
  dwellingLvl8: { x: 734, y: 4, w: 212, h: 245 },
  dwellingUpLvl1: { x: 538, y: 757, w: 178, h: 114 },
  dwellingUpLvl2: { x: 168, y: 900, w: 188, h: 109 },
  dwellingUpLvl3: { x: 364, y: 900, w: 200, h: 98 },
  dwellingUpLvl4: { x: 212, y: 757, w: 184, h: 127 },
  dwellingUpLvl5: { x: 4, y: 757, w: 200, h: 135 },
  dwellingUpLvl6: { x: 530, y: 316, w: 269, h: 188 },
  dwellingUpLvl7: { x: 250, y: 565, w: 180, h: 183 },
  dwellingUpLvl8: { x: 310, y: 316, w: 212, h: 237 },
  fort: { x: 4, y: 316, w: 298, h: 241 },
  grail: { x: 572, y: 900, w: 118, h: 82 },
  mageGuild1: { x: 404, y: 757, w: 126, h: 117 },
  mageGuild2: { x: 404, y: 757, w: 126, h: 117 },
  mageGuild3: { x: 404, y: 757, w: 126, h: 117 },
  mageGuild4: { x: 404, y: 757, w: 126, h: 117 },
  marketplace: { x: 4, y: 1019, w: 212, h: 76 },
  resourceSilo: { x: 224, y: 1019, w: 104, h: 73 },
  ship: { x: 684, y: 565, w: 242, h: 136 },
  shipyard: { x: 684, y: 565, w: 242, h: 136 },
  special1: { x: 336, y: 1019, w: 98, h: 68 },
  special2: { x: 698, y: 900, w: 138, h: 80 },
  special3: { x: 724, y: 757, w: 176, h: 112 },
  tavern: { x: 724, y: 757, w: 176, h: 112 },
  townHall: { x: 438, y: 565, w: 238, h: 143 },
  villageHall: { x: 438, y: 565, w: 238, h: 143 },
}

export const GOONK_SHEET: TownSheet = {
  width: 1024,
  height: HEIGHT,
  areas: AREAS,
}
