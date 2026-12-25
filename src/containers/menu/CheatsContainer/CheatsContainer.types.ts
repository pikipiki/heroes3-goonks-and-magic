import type { CheatCode } from '../../../browser/cheat-codes.mjs'
import type { GameMenuState } from '../../../browser/engine/game-menu-schema.mjs'

export interface CheatsContainerProps {
  readonly game: GameMenuState
  readonly onApply: (cheat: CheatCode) => void
}
