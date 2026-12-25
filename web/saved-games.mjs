import { gameOrders } from './engine/game-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { readSavedGames } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { restartLaunchURL } from './menu-launch.mjs'
import { showSavedGames } from './ui/mui-runtime.mjs'
const SAVED_GAMES_KIND = 'load'
export function createSavedGames({ root, menu, send, deleteAutosave }) {
  const state = createStateStore({
    saves: {},
    requestedIndex: null,
  })
  function choose(index) {
    state.publish({ ...state.read(), requestedIndex: index })
    gameOrders.chooseSave(send, index)
  }
  async function deleteAndReopen() {
    await deleteAutosave()
    location.replace(restartLaunchURL(location.href, orderCodes.openSavedGames))
  }
  function settle(saves, opened) {
    const { requestedIndex } = state.read()
    return opened && requestedIndex !== saves.selectedIndex
      ? requestedIndex
      : null
  }
  function update(next) {
    const saves = readSavedGames(next)
    const opened = menu.dataset['kind'] === SAVED_GAMES_KIND
    if (saves) {
      state.publish({ saves, requestedIndex: settle(saves, opened) })
    }
    if (opened) {
      return
    }
    menu.dataset['kind'] = SAVED_GAMES_KIND
    showSavedGames(menu, {
      root,
      state,
      send,
      actions: { choose, deleteAutosave: deleteAndReopen },
    })
  }
  return { update }
}
