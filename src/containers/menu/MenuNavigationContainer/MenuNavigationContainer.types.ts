import type { RefCallback } from 'react'
import type { GameMenuActions } from '../../../browser/game-menu-screen.mjs'
import type {
  GameMenuScreenState,
  MenuPage,
} from '../../../browser/game-menu-state.mjs'

export type MenuEntry = MenuPage | 'save'

export interface MenuNavigationContainerProps {
  readonly screen: GameMenuScreenState
  readonly actions: Pick<GameMenuActions, 'save' | 'show'>
  readonly guardFocus: RefCallback<HTMLElement>
}
