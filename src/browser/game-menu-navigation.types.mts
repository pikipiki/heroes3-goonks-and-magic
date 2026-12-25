import type { MenuPage } from './game-menu-state.types.mjs'
import type { GameMenuStore } from './game-menu-store.types.mjs'
import type { HostedMatchPage } from './menu-hosted-match.types.mjs'

export interface MenuNavigation {
  readonly openHome: () => void
  readonly openHostedMatch: (matchCode?: string | null) => void
  readonly show: (page: MenuPage) => void
  readonly back: () => void
  readonly close: () => void
}

export interface MenuNavigationOptions {
  readonly menu: GameMenuStore
  readonly hosted: HostedMatchPage
  readonly toggle: HTMLElement
  readonly measureStorage: () => Promise<void>
}
