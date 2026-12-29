import { renderResources } from './resources.mjs'
import { sceneTitle } from './scene-texts.mjs'
import { clearRenderedNodes } from './ui/render.mjs'

import type { MobileChromeOptions } from './mobile-chrome.types.mjs'

const MENU_MODES = new Set(['menu', 'lobby', 'load', 'campaign', 'connecting'])
const HOME_MODES = new Set(['menu', 'connecting'])
const MODES_WITHOUT_RESOURCES = new Set(['battle', 'hero', 'hero-exchange'])

export function createMobileChrome(options: MobileChromeOptions): () => void {
  const {
    root,
    title,
    resources,
    menu,
    resourcesMount,
    navigationMount,
    menuMount,
    sceneControls,
  } = options

  function update(): void {
    const state = options.current()
    title.textContent = sceneTitle(state)
    const hasResources = renderResources(
      resources,
      state.resources,
      state.resourceTypes,
    )
    resourcesMount.toggle(hasResources)
    sceneControls.setResources(hasResources)
    sceneControls.update(options.current())
    const resourcesVisible =
      hasResources && !MODES_WITHOUT_RESOURCES.has(options.current().mode)
    root.dataset.hasResources = String(resourcesVisible)
    options.updateCalendar(options.current(), options.recruitsOpen())
    const menuVisible = MENU_MODES.has(options.current().mode)
    navigationMount.toggle(options.current().mode !== 'campaign')
    if (menuVisible) {
      menuMount.show()
    } else if (menuMount.mounted) {
      clearRenderedNodes(menu)
      delete menu.dataset.kind
      menuMount.hide()
    }

    const mode = options.current().mode
    if (HOME_MODES.has(mode)) {
      options.home.update(mode)
    }

    if (options.current().mode === 'load') {
      options.savedGames.update(options.current())
    }

    options.lobby.update(options.current())
    if (options.current().mode === 'campaign') {
      options.campaignCatalogue.update(options.current())
    }
  }

  return update
}
