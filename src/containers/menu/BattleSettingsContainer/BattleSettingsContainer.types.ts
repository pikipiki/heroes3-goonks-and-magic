import type { GameMenuPictures } from '../../../browser/game-menu-screen.mjs'
import type { MenuPreferences } from '../../../browser/menu-preferences.mjs'

export interface BattleSettingsContainerProps {
  readonly preferences: MenuPreferences
  readonly pictures: GameMenuPictures
  readonly onChange: (changes: Partial<MenuPreferences>) => void
}
