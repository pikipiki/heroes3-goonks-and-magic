import type { MenuPage } from './game-menu-state.mjs'
import type { GameMenuStore } from './game-menu-store.mjs'
import type { HostedMatchPage } from './menu-hosted-match.mjs'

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

const HOME_MODE = 'menu'

const PAGES_KEEPING_STATUS: readonly MenuPage[] = ['new-game', 'storage-help']

function focusToggle(toggle: HTMLElement): void {
  if (!toggle.closest('[aria-hidden=true]')) {
    toggle.focus({ preventScroll: true })
  }
}

export function createMenuNavigation({
  menu,
  hosted,
  toggle,
  measureStorage,
}: MenuNavigationOptions): MenuNavigation {
  function enter(page: MenuPage, returnedFrom: MenuPage | null = null): void {
    menu.update({ open: true, page, returnedFrom })

    if (page === 'storage' && !menu.read().temporaryStorage) {
      void measureStorage()
    }
  }

  function close(): void {
    hosted.dispose()
    menu.update({ open: false })
  }

  function openHome(): void {
    if (!menu.read().open) {
      focusToggle(toggle)
    }

    menu.update({ status: null })
    enter('home')
  }

  function openHostedMatch(matchCode: string | null = null): void {
    const { game, open } = menu.read()

    if (!window.goonkHostedAlerts || game.mode !== HOME_MODE) {
      return
    }

    if (!open && document.activeElement === document.body) {
      focusToggle(toggle)
    }

    hosted.request(matchCode)
    menu.update({ status: null })
    enter('hosted-match')
  }

  function show(page: MenuPage): void {
    if (page === 'hosted-match') {
      openHostedMatch()

      return
    }

    if (!PAGES_KEEPING_STATUS.includes(page)) {
      menu.update({ status: null })
    }

    enter(page)
  }

  function back(): void {
    const { page } = menu.read()

    if (page === 'hosted-match') {
      if (hosted.back()) {
        return
      }

      if (window.goonkMobileActive) {
        close()

        return
      }
    }

    enter(page === 'storage-help' ? 'storage' : 'home', page)
  }

  return { openHome, openHostedMatch, show, back, close }
}
