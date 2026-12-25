import type { GameMenuPictures } from '../../../browser/game-menu-screen.types.mjs'
import type { MenuPreferences } from '../../../browser/menu-preferences.types.mjs'

export interface BattleSettingsContainerProps {
  readonly preferences: MenuPreferences
  readonly pictures: GameMenuPictures
  readonly onChange: (changes: Partial<MenuPreferences>) => void
}
