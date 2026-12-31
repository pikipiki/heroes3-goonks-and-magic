import { CASTLE_SCENERY } from './sceneries/castle-scenery.mjs'
import { CONFLUX_SCENERY } from './sceneries/conflux-scenery.mjs'
import { DUNGEON_SCENERY } from './sceneries/dungeon-scenery.mjs'
import { FORTRESS_SCENERY } from './sceneries/fortress-scenery.mjs'
import { GOONK_SCENERY } from './sceneries/goonk-scenery.mjs'
import { INFERNO_SCENERY } from './sceneries/inferno-scenery.mjs'
import { NECROPOLIS_SCENERY } from './sceneries/necropolis-scenery.mjs'
import { RAMPART_SCENERY } from './sceneries/rampart-scenery.mjs'
import { STRONGHOLD_SCENERY } from './sceneries/stronghold-scenery.mjs'
import { TOWER_SCENERY } from './sceneries/tower-scenery.mjs'
import { CASTLE_SHEET } from './sheets/castle-sheet.mjs'
import { CONFLUX_SHEET } from './sheets/conflux-sheet.mjs'
import { DUNGEON_SHEET } from './sheets/dungeon-sheet.mjs'
import { FORTRESS_SHEET } from './sheets/fortress-sheet.mjs'
import { GOONK_SHEET } from './sheets/goonk-sheet.mjs'
import { INFERNO_SHEET } from './sheets/inferno-sheet.mjs'
import { NECROPOLIS_SHEET } from './sheets/necropolis-sheet.mjs'
import { RAMPART_SHEET } from './sheets/rampart-sheet.mjs'
import { STRONGHOLD_SHEET } from './sheets/stronghold-sheet.mjs'
import { TOWER_SHEET } from './sheets/tower-sheet.mjs'
import type { TownModel } from '../contracts/town.types.mjs'

export const TOWN_MODELS: Readonly<Record<string, TownModel>> = {
  castle: { scenery: CASTLE_SCENERY, sheet: CASTLE_SHEET, hasOwnFar: true },
  conflux: { scenery: CONFLUX_SCENERY, sheet: CONFLUX_SHEET, hasOwnFar: false },
  dungeon: { scenery: DUNGEON_SCENERY, sheet: DUNGEON_SHEET, hasOwnFar: false },
  fortress: {
    scenery: FORTRESS_SCENERY,
    sheet: FORTRESS_SHEET,
    hasOwnFar: false,
  },
  goonk: {
    scenery: GOONK_SCENERY,
    sheet: GOONK_SHEET,
    hasOwnFar: false,
    portrait: 'portrait-v2.webp',
  },
  inferno: { scenery: INFERNO_SCENERY, sheet: INFERNO_SHEET, hasOwnFar: false },
  necropolis: {
    scenery: NECROPOLIS_SCENERY,
    sheet: NECROPOLIS_SHEET,
    hasOwnFar: false,
  },
  rampart: { scenery: RAMPART_SCENERY, sheet: RAMPART_SHEET, hasOwnFar: false },
  stronghold: {
    scenery: STRONGHOLD_SCENERY,
    sheet: STRONGHOLD_SHEET,
    hasOwnFar: false,
  },
  tower: { scenery: TOWER_SCENERY, sheet: TOWER_SHEET, hasOwnFar: false },
}
