import type { RefCallback } from 'react'
import type { GameMenuServices } from '../../../browser/game-menu-screen.mjs'
import type {
  GameMenuScreenState,
  MenuPage,
} from '../../../browser/game-menu-state.mjs'

export interface MenuPageContainerProps extends Pick<
  GameMenuServices,
  'actions' | 'hostname' | 'pictures'
> {
  readonly screen: GameMenuScreenState
  readonly guardFocus: RefCallback<HTMLElement>
}

export interface PageContentProps extends MenuPageContainerProps {
  readonly page: Exclude<MenuPage, 'home' | 'hosted-match'>
}
