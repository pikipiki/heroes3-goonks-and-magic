import type { AutosaveStatus } from './autosave.mjs'
import type { GameMenuState } from './engine/game-menu-schema.mjs'
import type { MapSettings } from './map-settings.mjs'
import type { MenuPreferences } from './menu-preferences.types.mjs'
import type { MenuSound, SoundNews } from './menu-sound.mjs'
import type { StorageMeasure } from './menu-storage.types.mjs'

export type MenuPage =
  | 'cheats'
  | 'home'
  | 'hosted-match'
  | 'new-game'
  | 'settings'
  | 'storage'
  | 'storage-help'

export type MenuNews =
  | SoundNews
  | 'alertsOff'
  | 'alertsOn'
  | 'codeSent'
  | 'saveFailed'
  | 'saveUnavailable'
  | 'saved'
  | 'saving'
  | 'settingsApplied'
  | 'settingsSaved'

export interface MenuStatus {
  readonly news: MenuNews | null
  readonly detail: string
}

export interface MenuMovement extends MapSettings {
  readonly ready: boolean
  readonly pending: boolean
}

export interface MenuAlerts {
  readonly supported: boolean
  readonly enabled: boolean
  readonly pending: boolean
}

export interface MenuProgress {
  readonly open: boolean
  readonly page: MenuPage
  readonly returnedFrom: MenuPage | null
  readonly game: GameMenuState
  readonly status: MenuStatus | null
  readonly autosave: AutosaveStatus | null
  readonly saving: boolean
  readonly saveRequested: boolean
  readonly leaving: boolean
  readonly storage: StorageMeasure
}

export interface MenuSurroundings {
  readonly sound: MenuSound
  readonly movement: MenuMovement
  readonly alerts: MenuAlerts
  readonly preferences: MenuPreferences
  readonly temporaryStorage: boolean
  readonly hostedMatches: boolean
  readonly mobileLayout: boolean
}

export type GameMenuScreenState = MenuProgress & MenuSurroundings
