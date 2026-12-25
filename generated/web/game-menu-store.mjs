import { createStateStore } from './engine/state-store.mjs'
import { CLOSED_MENU } from './game-menu-state.mjs'
import { readMenuPreferences } from './menu-preferences.mjs'
import { isMobileLayout } from './mobile-render.mjs'
function readSurroundings({ sound, movement, alerts }) {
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
export function createGameMenuStore(instruments) {
  const { read, subscribe, publish } = createStateStore({
    ...CLOSED_MENU,
    ...readSurroundings(instruments),
    saving: window.goonkAutosaveStatus?.phase === 'saving',
  })
  function update(changes = {}) {
    publish({ ...read(), ...changes, ...readSurroundings(instruments) })
  }
  return { read, subscribe, update }
}
