import { opfsList } from '../opfs-worker.js'
import { enableDisplay, sendOrder } from './engine/engine-gate.mjs'
import { watchState } from './engine/engine-state.mjs'
import { createGameMenuScreen } from './game-menu-screen.mjs'
import { shieldFromLateClicks } from './menu-press.mjs'
import { bindPress } from './mobile-press.mjs'
import { isMobileLayout } from './mobile-render.mjs'
import { warmSpellIcons } from './spell-icons.mjs'
import { createUIElement } from './ui/material-components.mjs'

const DISPLAY_INTERVAL = 250
const MOBILE_DISPLAY = 1
const DESKTOP_DISPLAY = 2

function mountToggle(): HTMLButtonElement {
  const toggle = createUIElement('button')
  toggle.id = 'game-menu-toggle'
  toggle.textContent = '☰'
  toggle.setAttribute('aria-label', 'Menu du jeu')

  const brand = document.querySelector('#mobile-app .mobile-brand')

  if (brand) {
    brand.replaceWith(toggle)
  } else {
    document.body.append(toggle)
  }

  return toggle
}

function keepDisplayEnabled(isReady: () => boolean): void {
  function enable(): void {
    enableDisplay(window.goonkMobileActive ? MOBILE_DISPLAY : DESKTOP_DISPLAY)

    if (isReady()) {
      clearInterval(timer)
    }
  }

  const timer = setInterval(enable, DISPLAY_INTERVAL)
}

function mountGameMenu(): void {
  warmSpellIcons()

  if (!document.querySelector('#mobile-app') && isMobileLayout()) {
    window.addEventListener('goonk-mobile-mounted', mountGameMenu, {
      once: true,
    })

    return
  }

  if (document.querySelector('#game-menu-toggle')) {
    return
  }

  const toggle = mountToggle()
  const root = document.querySelector('#mobile-viewport') ?? document.body
  const host = document.createElement('div')
  root.append(host)

  const screen = createGameMenuScreen({
    host,
    root,
    toggle,
    send: sendOrder,
    listFiles: opfsList,
  })

  const raiseShield = shieldFromLateClicks(document)

  function openMenu(): void {
    raiseShield()
    screen.openHome()
  }

  watchState(screen.observe)
  window.addEventListener('goonk-open-hosted-match', screen.openHostedMatch)
  window.addEventListener('goonk-autosave-status', ({ detail }) =>
    screen.settleSave(detail),
  )
  keepDisplayEnabled(screen.isReady)
  bindPress(toggle, openMenu)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountGameMenu)
} else {
  mountGameMenu()
}
