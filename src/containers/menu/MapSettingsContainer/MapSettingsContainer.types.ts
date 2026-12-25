import type {
  GameMenuActions,
  GameMenuPictures,
} from '../../../browser/game-menu-screen.types.mjs'
import type { MenuMovement } from '../../../browser/game-menu-state.types.mjs'
import type { MenuPreferences } from '../../../browser/menu-preferences.types.mjs'

export interface MapSettingsContainerProps {
  readonly movement: MenuMovement
  readonly preferences: MenuPreferences
  readonly pictures: GameMenuPictures
  readonly actions: Pick<
    GameMenuActions,
    'changeMovement' | 'changePreferences'
  >
}
