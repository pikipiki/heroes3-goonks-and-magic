import { cheatsMarkup } from './game-menu-markup.mjs'
import { pageTitles } from './game-menu-model.mjs'
import { renderMenuStorage } from './game-menu-storage.mjs'
import { storageHelp } from './game-storage.mjs'
import { mountHostedTurnNotifications } from './hosted-turn-notifications.mjs'
import { getLanguage } from './i18n.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'
function emptyPage(content) {
  renderMarkup(content, '')
  delete content.dataset['view']
  delete content.dataset['storage']
}
function showStorageHelp(content) {
  const { dataset } = content
  delete dataset['storage']
  if (dataset['view'] === 'storage-help') return
  dataset['view'] = 'storage-help'
  renderMarkup(content, storageHelp())
}
export function createMenuPages(parts) {
  const { dialog, title, content, chrome, settings, getState } = parts
  let hosted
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
  const views = {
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
  const pages = {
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
