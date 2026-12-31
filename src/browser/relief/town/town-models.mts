import { CASTLE_SCENERY } from './sceneries/castle-scenery.mjs'
import { CASTLE_SHEET } from './sheets/castle-sheet.mjs'
import type { TownModel } from '../contracts/town.types.mjs'

export const TOWN_MODELS: Readonly<Record<string, TownModel>> = {
  castle: { scenery: CASTLE_SCENERY, sheet: CASTLE_SHEET, hasOwnFar: true },
}
