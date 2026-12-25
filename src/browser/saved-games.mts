import { gameOrders } from './engine/game-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { readSavedGames } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { restartLaunchURL } from './menu-launch.mjs'
import { showSavedGames } from './ui/mui-runtime.mjs'
import type { SavedGamesState } from './engine/saved-games-schema.mjs'
import type {
  SavedGamesOptions,
  SavedGamesScreen,
  SavedGamesScreenState,
} from './saved-games.types.mjs'

const SAVED_GAMES_KIND = 'load'

export function createSavedGames({
  root,
  menu,
  send,
  deleteAutosave,
}: SavedGamesOptions): SavedGamesScreen {
  const state = createStateStore<SavedGamesScreenState>({
    saves: {},
    requestedIndex: null,
  })

  function choose(index: number): void {
    state.publish({ ...state.read(), requestedIndex: index })
    gameOrders.chooseSave(send, index)
  }

  async function deleteAndReopen(): Promise<void> {
    await deleteAutosave()
    location.replace(restartLaunchURL(location.href, orderCodes.openSavedGames))
  }

  function settle(saves: SavedGamesState, opened: boolean): number | null {
    const { requestedIndex } = state.read()

    return opened && requestedIndex !== saves.selectedIndex
      ? requestedIndex
      : null
  }

  function update(next: unknown): void {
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
