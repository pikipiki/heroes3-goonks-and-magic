import { canSendOrders } from './engine/engine-gate.mjs'
import { gameOrders } from './engine/game-orders.mjs'
import { blocksStorage, newsOf } from './game-menu-state.mjs'
import { setLanguage } from './i18n.mjs'
import { saveMenuPreferences } from './menu-preferences.mjs'
import type { AutosaveStatus } from './autosave.mjs'
import type { CheatCode } from './cheat-codes.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MenuStatus } from './game-menu-state.mjs'
import type { GameMenuStore, MenuInstruments } from './game-menu-store.mjs'
import type { MapSettings } from './map-settings.mjs'
import type { MenuPreferences } from './menu-preferences.mjs'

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

const SAVE_EVENT = 'goonk-save-now'

function savedStatus({ phase, error }: AutosaveStatus): MenuStatus {
  if (phase === 'error') {
    return error ? { news: null, detail: error } : newsOf('saveFailed')
  }

  return newsOf(phase === 'saved' ? 'saved' : 'saveUnavailable')
}

function createGameRequests({
  menu,
  send,
}: MenuRequestsOptions): Pick<
  MenuRequests,
  'leaveGame' | 'save' | 'settleSave' | 'useCheat'
> {
  function save(): void {
    menu.update({ saveRequested: true, status: newsOf('saving') })
    window.dispatchEvent(new Event(SAVE_EVENT))
  }

  function settleSave(result: AutosaveStatus): void {
    const saving = result.phase === 'saving'

    if (saving || !menu.read().saveRequested) {
      menu.update({ autosave: result, saving })

      return
    }

    menu.update({
      autosave: result,
      saving,
      saveRequested: false,
      status: savedStatus(result),
    })
  }

  function leaveGame(): void {
    const { leaving, game } = menu.read()

    if (leaving || !game.day || !canSendOrders()) {
      return
    }

    menu.update({ leaving: true })
    gameOrders.leaveGame(send)
  }

  function useCheat(cheat: CheatCode): void {
    gameOrders.useCheat(send, cheat.id)
    menu.update({ status: { news: 'codeSent', detail: cheat.code } })
  }

  return { save, settleSave, leaveGame, useCheat }
}

export function createMenuRequests(options: MenuRequestsOptions): MenuRequests {
  const { menu, sound, movement, alerts } = options

  async function switchAlerts(): Promise<void> {
    const change = alerts.toggle()

    menu.update()
    menu.update({
      status: newsOf((await change) ? 'alertsOn' : 'alertsOff'),
    })
  }

  function changeMovement(changes: Partial<MapSettings>): void {
    const stored = movement.change(changes)

    menu.update({
      status: newsOf(stored ? 'settingsSaved' : 'settingsApplied'),
    })
  }

  function toggleAlerts(): void {
    void switchAlerts()
  }

  function changePreferences(changes: Partial<MenuPreferences>): void {
    saveMenuPreferences(changes)
    menu.update()
  }

  function changeLanguage(language: string): void {
    setLanguage(language)
  }

  function manageStorage(): void {
    if (!blocksStorage(menu.read().game)) {
      location.assign(new URL('../storage.html', import.meta.url))
    }
  }

  return {
    ...createGameRequests(options),
    toggleSound: sound.toggle,
    toggleAlerts,
    changeMovement,
    changePreferences,
    changeLanguage,
    manageStorage,
  }
}
