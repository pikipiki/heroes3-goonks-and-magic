import type { StateSource } from './engine/state-store.types.mjs'
import type {
  GameMenuScreenState,
  MenuProgress,
} from './game-menu-state.types.mjs'

export interface GameMenuStore extends StateSource<GameMenuScreenState> {
  readonly update: (changes?: Partial<MenuProgress>) => void
}
