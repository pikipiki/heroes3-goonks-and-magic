import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type {
  SavedGamesActions,
  SavedGamesScreenState,
} from '../../../browser/saved-games.types.mjs'

export interface SavedGamesContainerProps {
  readonly root: Element
  readonly state: StateSource<SavedGamesScreenState>
  readonly actions: SavedGamesActions
}
