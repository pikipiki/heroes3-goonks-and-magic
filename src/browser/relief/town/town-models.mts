import { CASTLE_LAND } from './lands/castle-land.mjs'
import { CONFLUX_LAND } from './lands/conflux-land.mjs'
import { DUNGEON_LAND } from './lands/dungeon-land.mjs'
import { FORTRESS_LAND } from './lands/fortress-land.mjs'
import { GOONK_LAND } from './lands/goonk-land.mjs'
import { INFERNO_LAND } from './lands/inferno-land.mjs'
import { NECROPOLIS_LAND } from './lands/necropolis-land.mjs'
import { RAMPART_LAND } from './lands/rampart-land.mjs'
import { STRONGHOLD_LAND } from './lands/stronghold-land.mjs'
import { TOWER_LAND } from './lands/tower-land.mjs'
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
  castle: {
    scenery: CASTLE_SCENERY,
    sheet: CASTLE_SHEET,
    land: CASTLE_LAND,
    hasOwnFar: true,
  },
  conflux: {
    scenery: CONFLUX_SCENERY,
    sheet: CONFLUX_SHEET,
    land: CONFLUX_LAND,
    hasOwnFar: false,
  },
  dungeon: {
    scenery: DUNGEON_SCENERY,
    sheet: DUNGEON_SHEET,
    land: DUNGEON_LAND,
    hasOwnFar: false,
  },
  fortress: {
    scenery: FORTRESS_SCENERY,
    sheet: FORTRESS_SHEET,
    land: FORTRESS_LAND,
    hasOwnFar: false,
  },
  goonk: {
    scenery: GOONK_SCENERY,
    sheet: GOONK_SHEET,
    land: GOONK_LAND,
    hasOwnFar: false,
    portrait: 'portrait-v2.webp',
  },
  inferno: {
    scenery: INFERNO_SCENERY,
    sheet: INFERNO_SHEET,
    land: INFERNO_LAND,
    hasOwnFar: false,
  },
  necropolis: {
    scenery: NECROPOLIS_SCENERY,
    sheet: NECROPOLIS_SHEET,
    land: NECROPOLIS_LAND,
    hasOwnFar: false,
  },
  rampart: {
    scenery: RAMPART_SCENERY,
    sheet: RAMPART_SHEET,
    land: RAMPART_LAND,
    hasOwnFar: false,
  },
  stronghold: {
    scenery: STRONGHOLD_SCENERY,
    sheet: STRONGHOLD_SHEET,
    land: STRONGHOLD_LAND,
    hasOwnFar: false,
  },
  tower: {
    scenery: TOWER_SCENERY,
    sheet: TOWER_SHEET,
    land: TOWER_LAND,
    hasOwnFar: false,
  },
}
