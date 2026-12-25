import type { GameMenuState } from '../../../browser/engine/game-menu-schema.mjs'
import type { MenuSound } from '../../../browser/menu-sound.mjs'

export interface SoundContainerProps {
  readonly sound: MenuSound
  readonly game: GameMenuState
  readonly onToggle: () => void
}
