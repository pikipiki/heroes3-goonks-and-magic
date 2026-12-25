import { watchState } from './engine/engine-state.mjs'
import {
  canJoinHostedMatch,
  enableDisplay,
  sendOrder,
} from './engine/engine-gate.mjs'
import { gameOrders } from './engine/game-orders.mjs'
import { opfsList } from '../opfs-worker.js'
import { installAudioRecovery } from './audio-recovery.mjs'
import type { AutosaveStatus } from './autosave.mjs'
import { createMenuActions, mutedKey } from './game-menu-actions.mjs'
import type { MenuProgress } from './game-menu-actions.mjs'
import { createMenuChrome } from './game-menu-chrome.mjs'
import { menuMarkup } from './game-menu-markup.mjs'
import { autosaveMessage, savedMessage } from './game-menu-messages.mjs'
import type { MenuSound, MenuState } from './game-menu-model.mjs'
import { createMenuPages } from './game-menu-pages.mjs'
import type { MenuPages } from './game-menu-pages.mjs'
import { createMenuSettings } from './game-menu-settings.mjs'
import type { MenuSettings } from './game-menu-settings.mjs'
import { requestedHostedMatch } from './hosted-turn-notifications.mjs'
import { getLanguage } from './i18n.mjs'
import { protectMenuButtons } from './menu-press.mjs'
import { bindPress } from './mobile-press.mjs'
import { isMobileLayout } from './mobile-render.mjs'
import { required } from './required-value.mjs'
import { warmSpellIcons } from './spell-icons.mjs'
import { createTurnNotifications } from './turn-notifications.mjs'
import {
  createUIElement,
  renderMarkup,
  useScreenComponents,
} from './ui/material-components.mjs'
import { uiText } from './ui/primitives.mjs'

const leftGameModes: readonly unknown[] = ['connecting', 'lobby', 'menu']

function startsMuted(): boolean {
  try {
    return localStorage.getItem(mutedKey) === 'true'
  } catch {
    return false
  }
}

function mountToggle() {
  const toggle = createUIElement('button')
  toggle.id = 'game-menu-toggle'
  toggle.textContent = '☰'
  toggle.setAttribute('aria-label', 'Menu du jeu')
  const brand = document.querySelector('#mobile-app .mobile-brand')
  if (brand) brand.replaceWith(toggle)
  else document.body.append(toggle)

  return toggle
}

function mountDialog() {
  const dialog = document.createElement('dialog')
  dialog.id = 'game-menu'
  useScreenComponents(dialog)
  dialog.setAttribute('aria-labelledby', 'game-menu-title')
  renderMarkup(dialog, menuMarkup)
  const viewport = document.querySelector('#mobile-viewport') ?? document.body
  viewport.append(dialog)

  const part = (selector: string) =>
    required(dialog.querySelector<HTMLElement>(selector), selector)

  return {
    dialog,
    title: part('#game-menu-title'),
    content: part('.game-menu-body'),
    status: part('.game-menu-status'),
    autosave: part('.autosave-status'),
  }
}

function keepEngineEnabled(sound: MenuSound) {
  const timer = setInterval(() => {
    enableDisplay(window.goonkMobileActive ? 1 : 2)
    if (sound.ready) clearInterval(timer)
  }, 250)
}

function createOnlineTurn() {
  const notice = document.createElement('p')
  notice.className = 'desktop-online-turn'
  notice.setAttribute('role', 'status')

  return ({ onlineGame, mode, turn }: MenuState) => {
    if (isMobileLayout() || !onlineGame || mode !== 'map' || turn) {
      notice.remove()
      notice.textContent = ''

      return
    }

    if (!notice.isConnected) document.body.append(notice)

    const text = uiText(
      'Waiting for the other player’s turn…',
      'Tour de l’autre joueur…',
    )
    if (notice.textContent !== text) notice.textContent = text
  }
}

function observeSound(sound: MenuSound, { audioMuted }: MenuState) {
  if (!sound.ready) {
    sound.ready = true
    if (!sound.muted) return

    sound.pending = true
    gameOrders.setSoundMuted(sendOrder, true)
  } else if (sound.pending !== null) {
    if (audioMuted === sound.pending) sound.pending = null
  } else if (typeof audioMuted === 'boolean') sound.muted = audioMuted
}

function createMenuParts() {
  const view = mountDialog()
  const menu: { state: MenuState } = { state: {} }

  const getState = () => menu.state

  const sound: MenuSound = {
    muted: startsMuted(),
    pending: null,
    ready: false,
    phase: 'loading',
  }
  const chrome = createMenuChrome({ ...view, getState })
  const alerts = createTurnNotifications({ language: getLanguage })
  const settings = createMenuSettings({ ...view, sound, alerts })
  const pages = createMenuPages({
    ...view,
    chrome,
    settings,
    listFiles: opfsList,
    getState,
  })
  const audio = installAudioRecovery({
    isMuted: () => sound.muted,
    onChange: ({ phase }) => {
      sound.phase = phase
      if (view.dialog.open && pages.page === 'settings') pages.render()
    },
  })
  const progress: MenuProgress = { newGame: false, saving: false }

  return {
    ...view,
    menu,
    getState,
    sound,
    chrome,
    alerts,
    settings,
    pages,
    audio,
    progress,
  }
}

type MenuParts = ReturnType<typeof createMenuParts>

function openHosted(
  { dialog, status, pages, getState }: MenuParts,
  requested: string | null = null,
) {
  if (!window.goonkHostedAlerts || getState().mode !== 'menu') return

  pages.page = 'hosted-match'
  pages.requested = requested
  status.textContent = ''
  pages.render(true)
  if (!dialog.open) dialog.showModal()
}

function observeGame(parts: MenuParts) {
  const { dialog, menu, sound, alerts, settings, pages, audio } = parts
  const { progress } = parts
  const showOnlineTurn = createOnlineTurn()
  let requested = requestedHostedMatch()
  watchState((received) => {
    const state = required(received, 'game state')
    menu.state = state
    settings.observe(state)
    showOnlineTurn(state)
    void alerts.update(state)
    if (progress.newGame && leftGameModes.includes(state.mode)) {
      progress.newGame = false
      dialog.close()
    }

    observeSound(sound, state)
    audio.observe()
    if (
      requested &&
      window.goonkHostedAlerts &&
      state.mode === 'menu' &&
      canJoinHostedMatch(window.Module)
    ) {
      openHosted(parts, requested)
      requested = null
    }

    pages.render()
    window.goonkGameMenuState = {
      muted: sound.muted,
      ready: sound.ready,
      native: state,
    }
  })
}

function observeSaves({ autosave, status, chrome, progress }: MenuParts) {
  const show = (result: AutosaveStatus) => {
    autosave.textContent = autosaveMessage(result)
    const saving = result.phase === 'saving'
    chrome.setSaving(saving)
    if (!progress.saving || saving) return

    progress.saving = false
    status.textContent = savedMessage(result)
  }

  window.addEventListener('goonk-autosave-status', ({ detail }) => show(detail))
}

function bindDialog(
  { dialog, status }: MenuParts,
  pages: MenuPages,
  settings: MenuSettings,
) {
  dialog.addEventListener('change', ({ target }) => {
    const stored = settings.change(target)
    if (stored === null) return

    pages.render()
    status.textContent = stored
      ? 'Réglages de déplacement mis à jour.'
      : 'Réglages appliqués pour cette session.'
  })
  dialog.addEventListener('close', () => {
    if (!dialog.open) pages.clear()
  })
  dialog.addEventListener('keydown', (event) => event.stopPropagation())
}

function mountGameMenu() {
  warmSpellIcons()
  if (!document.querySelector('#mobile-app') && isMobileLayout()) {
    window.addEventListener('goonk-mobile-mounted', mountGameMenu, {
      once: true,
    })

    return
  }

  if (document.querySelector('#game-menu-toggle')) return

  const toggle = mountToggle()
  const parts = createMenuParts()
  const { dialog, status, pages, chrome, settings } = parts
  window.addEventListener('goonk-open-hosted-match', () => openHosted(parts))
  keepEngineEnabled(parts.sound)
  observeGame(parts)
  observeSaves(parts)
  window.addEventListener('goonk-language', () => {
    if (dialog.open && pages.page === 'home') chrome.render('home')
  })
  const activate = createMenuActions({
    ...parts,
    openHosted: () => openHosted(parts),
    close() {
      presses.cancel()
      dialog.close()
      toggle.focus({ preventScroll: true })
    },
  })
  const presses = protectMenuButtons(dialog, activate, { nativeClick: true })
  bindPress(toggle, () => {
    presses.cancel()
    pages.page = 'home'
    pages.render(true)
    status.textContent = ''
    if (!dialog.open) dialog.showModal()
  })
  bindDialog(parts, pages, settings)
}

if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', mountGameMenu)
else mountGameMenu()
