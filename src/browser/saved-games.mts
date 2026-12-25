import { gameOrders } from './engine/game-orders.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { readSavedGames } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { restartLaunchURL } from './menu-launch.mjs'
import { showSavedGames } from './ui/mui-runtime.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { SavedGamesState } from './engine/saved-games-schema.mjs'
import type { StateSource } from './engine/state-store.mjs'

export interface SavedGamesScreenState {
  readonly saves: SavedGamesState
  readonly requestedIndex: number | null
}

export interface SavedGamesActions {
  readonly choose: (index: number) => void
  readonly deleteAutosave: () => Promise<void>
}

export interface SavedGamesServices {
  readonly root: Element
  readonly state: StateSource<SavedGamesScreenState>
  readonly send: SendOrder
  readonly actions: SavedGamesActions
}

export interface SavedGamesOptions {
  readonly root: Element
  readonly menu: HTMLElement
  readonly send: SendOrder
  readonly deleteAutosave: () => Promise<void>
}

export interface SavedGamesScreen {
  readonly update: (state: unknown) => void
}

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
