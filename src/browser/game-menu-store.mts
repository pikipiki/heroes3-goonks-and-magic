import { createStateStore } from './engine/state-store.mjs'
import { CLOSED_MENU } from './game-menu-state.mjs'
import { readMenuPreferences } from './menu-preferences.mjs'
import { isMobileLayout } from './mobile-render.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type {
  GameMenuScreenState,
  MenuProgress,
  MenuSurroundings,
} from './game-menu-state.mjs'
import type { createMapSettings } from './map-settings.mjs'
import type { MenuSoundControl } from './menu-sound.mjs'
import type { createTurnNotifications } from './turn-notifications.mjs'

export interface MenuInstruments {
  readonly sound: MenuSoundControl
  readonly movement: ReturnType<typeof createMapSettings>
  readonly alerts: ReturnType<typeof createTurnNotifications>
}

export interface GameMenuStore extends StateSource<GameMenuScreenState> {
  readonly update: (changes?: Partial<MenuProgress>) => void
}

function readSurroundings({
  sound,
  movement,
  alerts,
}: MenuInstruments): MenuSurroundings {
  return {
    sound: sound.read(),
    movement: movement.current,
    alerts: {
      supported: alerts.supported,
      enabled: alerts.enabled,
      pending: alerts.pending,
    },
    preferences: readMenuPreferences(),
    temporaryStorage: Boolean(window.Module?.goonkTemporaryStorage),
    hostedMatches: Boolean(
      window.goonkHostedAlerts && !window.goonkMobileActive,
    ),
    mobileLayout: isMobileLayout(),
  }
}

export function createGameMenuStore(
  instruments: MenuInstruments,
): GameMenuStore {
  const { read, subscribe, publish } = createStateStore<GameMenuScreenState>({
    ...CLOSED_MENU,
    ...readSurroundings(instruments),
    saving: window.goonkAutosaveStatus?.phase === 'saving',
  })

  function update(changes: Partial<MenuProgress> = {}): void {
    publish({ ...read(), ...changes, ...readSurroundings(instruments) })
  }

  return { read, subscribe, update }
}
