import type { AutosaveStatus } from './autosave.mjs'
import type { CheatCode } from './cheat-codes.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MenuInstruments } from './game-menu-store.mjs'
import type { GameMenuStore } from './game-menu-store.types.mjs'
import type { MapSettings } from './map-settings.mjs'
import type { MenuPreferences } from './menu-preferences.types.mjs'

export interface MenuRequests {
  readonly save: () => void
  readonly settleSave: (result: AutosaveStatus) => void
  readonly leaveGame: () => void
  readonly useCheat: (cheat: CheatCode) => void
  readonly toggleSound: () => void
  readonly toggleAlerts: () => void
  readonly changeMovement: (changes: Partial<MapSettings>) => void
  readonly changePreferences: (changes: Partial<MenuPreferences>) => void
  readonly changeLanguage: (language: string) => void
  readonly manageStorage: () => void
}

export interface MenuRequestsOptions extends MenuInstruments {
  readonly menu: GameMenuStore
  readonly send: SendOrder
}
