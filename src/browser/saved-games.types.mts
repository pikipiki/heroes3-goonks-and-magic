import type { SendOrder } from './engine/order-codes.mjs'
import type { SavedGamesState } from './engine/saved-games-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'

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
