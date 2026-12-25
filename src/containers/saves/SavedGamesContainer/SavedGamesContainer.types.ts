import type { StateSource } from '../../../browser/engine/state-store.mjs'
import type {
  SavedGamesActions,
  SavedGamesScreenState,
} from '../../../browser/saved-games.mjs'

export interface SavedGamesContainerProps {
  readonly root: Element
  readonly state: StateSource<SavedGamesScreenState>
  readonly actions: SavedGamesActions
}
