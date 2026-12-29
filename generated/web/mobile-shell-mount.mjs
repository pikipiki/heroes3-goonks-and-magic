import { standardizeBackButtons } from './back-buttons.mjs'
import { createMobileShell } from './mobile-shell.mjs'
import { anchorMobileViewport } from './mobile-viewport.mjs'
import { required } from './required-value.mjs'
import { createRootSize } from './root-size.mjs'
import { createPanelMount, createUIElement } from './ui/material-components.mjs'
export function mountMobileShell() {
  document.documentElement.classList.add('goonk-mobile')
  const root = createMobileShell('fr')
  document.body.append(root)
  const sheet = required(root.querySelector('.mobile-sheet'), 'mobile sheet')
  const body = required(sheet.querySelector('.sheet-body'), 'mobile sheet body')
  const sheetMount = createPanelMount(sheet, root)
  standardizeBackButtons()
  const rootSize = createRootSize(root)
  const viewportFrame = document.createElement('div')
  viewportFrame.id = 'mobile-viewport'
  root.before(viewportFrame)
  viewportFrame.append(root)
  const viewportAnchor = anchorMobileViewport(viewportFrame)
  const townZoom = createUIElement('button')
  townZoom.className = 'town-zoom-control'
  townZoom.dataset.ui = 'town-view'
  const play = required(root.querySelector('.mobile-play'), 'mobile play area')
  play.append(townZoom)
  return { root, sheet, body, sheetMount, rootSize, viewportAnchor, townZoom }
}
export function mountMobilePanels(options) {
  const { root, resources, battleTeamActions, overview, townZoom, toast } =
    options
  const navigation = required(
    root.querySelector('.mobile-nav'),
    'mobile navigation',
  )
  const battlePanel = required(
    root.querySelector('.battle-panel'),
    'battle panel',
  )
  const battleSelection = required(
    battlePanel.querySelector('.battle-selection'),
    'battle selection',
  )
  const menu = required(root.querySelector('.mobile-menu'), 'mobile menu')
  const unitSubtitle = required(
    root.querySelector('.battle-unit-sub'),
    'battle unit subtitle',
  )
  const unitStats = required(
    root.querySelector('.battle-unit-stats'),
    'battle unit statistics',
  )
  const unitSubMount = createPanelMount(unitSubtitle, root)
  const unitStatsMount = createPanelMount(unitStats, root)
  const battlePanelMount = createPanelMount(battlePanel, root)
  const resourcesMount = createPanelMount(resources, root)
  const teamMount = createPanelMount(battleTeamActions, root)
  const overviewMount = createPanelMount(overview, root)
  const townZoomMount = createPanelMount(townZoom, root)
  const toastMount = createPanelMount(toast, root)
  const menuMount = createPanelMount(menu, root)
  const navMount = createPanelMount(navigation, root)
  menuMount.show()
  navMount.show()
  return {
    navigation,
    battlePanel,
    battleSelection,
    menu,
    unitSubtitle,
    unitStats,
    unitSubMount,
    unitStatsMount,
    battlePanelMount,
    resourcesMount,
    teamMount,
    overviewMount,
    townZoomMount,
    toastMount,
    menuMount,
    navMount,
  }
}
