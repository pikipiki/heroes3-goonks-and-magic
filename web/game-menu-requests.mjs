import { canSendOrders } from './engine/engine-gate.mjs'
import { gameOrders } from './engine/game-orders.mjs'
import { blocksStorage, newsOf } from './game-menu-state.mjs'
import { setLanguage } from './i18n.mjs'
import { saveMenuPreferences } from './menu-preferences.mjs'
const SAVE_EVENT = 'goonk-save-now'
function savedStatus({ phase, error }) {
  if (phase === 'error') {
    return error ? { news: null, detail: error } : newsOf('saveFailed')
  }
  return newsOf(phase === 'saved' ? 'saved' : 'saveUnavailable')
}
function createGameRequests({ menu, send }) {
  function save() {
    menu.update({ saveRequested: true, status: newsOf('saving') })
    window.dispatchEvent(new Event(SAVE_EVENT))
  }
  function settleSave(result) {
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
  function leaveGame() {
    const { leaving, game } = menu.read()
    if (leaving || !game.day || !canSendOrders()) {
      return
    }
    menu.update({ leaving: true })
    gameOrders.leaveGame(send)
  }
  function useCheat(cheat) {
    gameOrders.useCheat(send, cheat.id)
    menu.update({ status: { news: 'codeSent', detail: cheat.code } })
  }
  return { save, settleSave, leaveGame, useCheat }
}
export function createMenuRequests(options) {
  const { menu, sound, movement, alerts } = options
  async function switchAlerts() {
    const change = alerts.toggle()
    menu.update()
    menu.update({
      status: newsOf((await change) ? 'alertsOn' : 'alertsOff'),
    })
  }
  function changeMovement(changes) {
    const stored = movement.change(changes)
    menu.update({
      status: newsOf(stored ? 'settingsSaved' : 'settingsApplied'),
    })
  }
  function toggleAlerts() {
    void switchAlerts()
  }
  function changePreferences(changes) {
    saveMenuPreferences(changes)
    menu.update()
  }
  function changeLanguage(language) {
    setLanguage(language)
  }
  function manageStorage() {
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
