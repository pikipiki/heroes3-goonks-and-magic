import type { opfsList } from '../opfs-worker.js'
import type { MenuChrome } from './game-menu-chrome.mjs'
import { cheatsMarkup } from './game-menu-markup.mjs'
import { pageTitles } from './game-menu-model.mjs'
import type { MenuPage, MenuState } from './game-menu-model.mjs'
import type { MenuSettings } from './game-menu-settings.mjs'
import { renderMenuStorage } from './game-menu-storage.mjs'
import { storageHelp } from './game-storage.mjs'
import { mountHostedTurnNotifications } from './hosted-turn-notifications.mjs'
import { getLanguage } from './i18n.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'

type HostedAlerts = ReturnType<typeof mountHostedTurnNotifications>

export interface PageParts {
  readonly dialog: HTMLDialogElement
  readonly title: HTMLElement
  readonly content: HTMLElement
  readonly chrome: MenuChrome
  readonly settings: MenuSettings
  readonly listFiles: typeof opfsList
  readonly getState: () => MenuState
}

export interface MenuPages {
  page: MenuPage
  requested: string | null
  readonly hosted: HostedAlerts
  readonly render: (opening?: boolean) => void
  readonly clear: () => void
}

function emptyPage(content: HTMLElement) {
  renderMarkup(content, '')
  delete content.dataset['view']
  delete content.dataset['storage']
}

function showStorageHelp(content: HTMLElement) {
  const { dataset } = content
  delete dataset['storage']
  if (dataset['view'] === 'storage-help') return

  dataset['view'] = 'storage-help'
  renderMarkup(content, storageHelp())
}

export function createMenuPages(parts: PageParts): MenuPages {
  const { dialog, title, content, chrome, settings, getState } = parts
  let hosted: HostedAlerts
  let cheats = ''
  const { dataset } = content

  function disposeHosted() {
    hosted?.dispose()
    hosted = undefined
  }

  function showHosted() {
    if (dataset['view'] === 'hosted-match') return

    dataset['view'] = 'hosted-match'
    delete dataset['storage']
    disposeMaterialRoot(content)
    content.replaceChildren()
    hosted = mountHostedTurnNotifications(
      content,
      required(window.goonkHostedAlerts, 'hosted alerts'),
      getLanguage,
      () => dialog.close(),
      pages.requested,
    )
  }

  function showCheats() {
    delete dataset['storage']
    const markup = cheatsMarkup(getState())
    if (dataset['view'] === 'cheats' && cheats === markup) return

    dataset['view'] = 'cheats'
    cheats = markup
    renderMarkup(content, markup)
  }

  const views: Readonly<Record<MenuPage, () => void>> = {
    home: () => emptyPage(content),
    'hosted-match': showHosted,
    settings() {
      delete dataset['storage']
      settings.render(getState())
    },
    cheats: showCheats,
    storage: () => renderMenuStorage(content, getState(), parts.listFiles),
    'storage-help': () => showStorageHelp(content),
    'new-game'() {},
  }

  const pages: MenuPages = {
    page: 'home',
    requested: null,
    get hosted() {
      return hosted
    },
    render(opening = false) {
      if (!opening && !dialog.open) return

      const { page } = pages
      if (page !== 'hosted-match') disposeHosted()

      dialog.dataset['page'] = page
      title.textContent = pageTitles[page]
      chrome.render(page)
      views[page]()
    },
    clear() {
      pages.page = 'home'
      chrome.clear()
      disposeHosted()
      disposeMaterialRoot(content)
      content.replaceChildren()
      delete dataset['view']
      delete dataset['storage']
      settings.refreshSelects()
    },
  }

  return pages
}
