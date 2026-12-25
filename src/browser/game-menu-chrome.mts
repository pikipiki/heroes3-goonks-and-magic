import { hostedTitle } from './game-menu-model.mjs'
import type { MenuPage, MenuState } from './game-menu-model.mjs'
import { getLanguage } from './i18n.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'

export interface MenuChrome {
  readonly render: (page: MenuPage) => void
  readonly clear: () => void
  readonly setSaving: (pending: boolean) => void
}

interface ChromeParts {
  readonly title: HTMLElement
  readonly content: HTMLElement
  readonly status: HTMLElement
  readonly getState: () => MenuState
}

function navigationMarkup(state: MenuState): string {
  const hosted =
    !window.goonkMobileActive &&
    window.goonkHostedAlerts &&
    state.mode === 'menu'

  return [
    hosted ? `<button data-menu="hosted-match">${hostedTitle}</button>` : '',
    '<button data-menu="settings" aria-pressed="false">Réglages</button>',
    state.cheatsAllowed === false
      ? ''
      : '<button data-menu="cheats" aria-pressed="false">Codes de triche</button>',
    state.day
      ? `<button data-menu="save" translate="no">${getLanguage() === 'fr' ? 'Sauvegarder' : 'Save'}</button>`
      : '',
    '<button data-menu="storage" aria-pressed="false">Stockage du jeu</button>',
    state.day
      ? '<button data-menu="new-game" class="new-game-in-session">New game</button>'
      : '',
  ].join('')
}

function focusTitle(title: HTMLElement) {
  title.tabIndex = -1
  title.focus({ preventScroll: true })
  title.addEventListener('blur', () => title.removeAttribute('tabindex'), {
    once: true,
  })
}

function removeSection(section: HTMLElement, title: HTMLElement) {
  if (!section.isConnected) return

  if (section.contains(document.activeElement)) focusTitle(title)

  disposeMaterialRoot(section)
  section.remove()
}

function createNavigation({ title, content, getState }: ChromeParts) {
  const navigation = document.createElement('nav')
  navigation.setAttribute('aria-label', 'Rubriques du menu')
  let drawn = ''
  let saveButton: HTMLButtonElement | null = null
  let saving = window.goonkAutosaveStatus?.phase === 'saving'

  function updateSaveButton() {
    if (!saveButton) return

    const { autosaveAllowed, heroMoving } = getState()
    saveButton.disabled = !autosaveAllowed || !!heroMoving || saving
    saveButton.setAttribute('aria-busy', String(saving))
  }

  function draw(markup: string) {
    const focused = navigation.contains(document.activeElement)
    if (!navigation.isConnected) content.before(navigation)

    renderMarkup(navigation, markup, { stable: true })
    if (focused && !navigation.contains(document.activeElement))
      focusTitle(title)

    drawn = markup
    saveButton = navigation.querySelector<HTMLButtonElement>('[data-menu=save]')
  }

  return {
    render(visible: boolean) {
      if (visible) {
        const markup = navigationMarkup(getState())
        if (markup !== drawn) draw(markup)

        updateSaveButton()

        return
      }

      removeSection(navigation, title)
      drawn = ''
      saveButton = null
    },
    setSaving(pending: boolean) {
      saving = pending
      updateSaveButton()
    },
  }
}

export function createMenuChrome(parts: ChromeParts): MenuChrome {
  const { title, status } = parts
  const navigation = createNavigation(parts)
  const footer = document.createElement('footer')
  footer.className = 'game-menu-return'
  footer.dataset['uiSourceDock'] = 'true'

  function renderReturn(visible: boolean) {
    if (!visible) {
      removeSection(footer, title)

      return
    }

    if (footer.isConnected) return

    status.before(footer)
    renderMarkup(footer, '<button data-menu="back">Back</button>')
  }

  return {
    render(page) {
      navigation.render(page === 'home')
      renderReturn(page !== 'home' && page !== 'new-game' && page !== 'cheats')
    },
    clear() {
      navigation.render(false)
      renderReturn(false)
    },
    setSaving: navigation.setSaving,
  }
}
