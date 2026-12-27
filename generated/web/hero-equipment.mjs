import { heroOrders } from './engine/hero-orders.mjs'
import { createArtifactSwapReturn } from './artifact-swap-return.mjs'
import { closestTarget } from './closest-target.mjs'
import { createArmyActions } from './hero-army-actions.mjs'
import {
  createHeroArmyDockActions,
  createSheetActions,
} from './hero-equipment-actions.mjs'
import { createHeroView } from './hero-equipment-view.mjs'
import {
  clearSelection,
  createHeroSession,
  destinationOf,
  heroArmyOf,
  heroOf,
} from './hero-sheet-data.mjs'
import { required } from './required-value.mjs'
import { createTroopDeployment } from './troop-deployment.mjs'
import { createTroopEquipment } from './troop-equipment.mjs'
import {
  createPanelMount,
  useScreenComponents,
} from './ui/material-components.mjs'
export { paintArtifactIcons } from './artifact-icons.mjs'
export { armySlotMarkup } from './hero-army-markup.mjs'
export { equipmentSlotNames } from './hero-artifact-markup.mjs'
const heroModes = new Set(['hero', 'creature'])
if (typeof Image !== 'undefined') {
  const image = new Image()
  image.src = new URL('./h3-theme/hero-silhouette.svg', import.meta.url).href
  image.decode?.().catch(() => {})
}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'hero-equipment-page'
  useScreenComponents(panel)
  panel.setAttribute('aria-label', 'Hero equipment')
  return panel
}
function showsTranslatedText(session) {
  if (['army', 'sets', 'war-machines'].includes(session.tab)) return true
  if (session.tab !== 'skills') return false
  return !!heroOf(session).skills?.some(({ espionage }) => espionage)
}
function settleState(session, next, swapReturn) {
  const { state } = session
  const opened = !heroModes.has(state.mode) && next.mode === 'hero'
  const visiting = opened && next.heroWindow?.owned === false
  if (visiting) {
    session.tab = 'skills'
    clearSelection(session)
  }
  if (next.heroWindow?.id !== state.heroWindow?.id) session.destination = null
  if (session.confirming)
    session.confirming = swapReturn.settle(next.heroWindow)
  session.state = next
  if (!destinationOf(session)) session.destination = null
  return visiting
}
function bindPanel(panel, actions) {
  panel.addEventListener('dragstart', (event) => event.preventDefault())
  panel.addEventListener('click', (event) => {
    const button = closestTarget(event, 'button')
    if (!button || button.disabled) return
    const action = actions.find(([name]) => button.hasAttribute(name))
    action?.[1](button, event)
  })
}
function createDeployment({ command, root }, modeOf) {
  const dialog = createTroopDeployment({ root, command })
  let requested = null
  return {
    update: dialog.update,
    paint: dialog.paint,
    request(slot) {
      const mode = modeOf()
      if (mode === 'hero') dialog.show(slot)
      else if (mode === 'map') {
        requested = slot
        heroOrders.open(command)
      }
    },
    showRequested(mode) {
      if (requested === null || mode !== 'hero') return
      const slot = requested
      requested = null
      dialog.show(slot)
    },
  }
}
const signatureOf = ({ armies, heroWindow, troopDeployment, turn }) =>
  JSON.stringify([heroWindow, turn, armies, troopDeployment])
function createUpgradeAction(session, onUpgradeAll) {
  function upgradeArmy() {
    const troops = heroArmyOf(session)
    if (troops) {
      onUpgradeAll(troops.id)
    }
  }
  return upgradeArmy
}
function createHeroSheet(options, session, troopEquipment) {
  const { command, onViewChange, portrait, portraitSource, root } = options
  const swapReturn = createArtifactSwapReturn(command)
  const panel = createPanel()
  const play = required(root.querySelector('.mobile-play'), 'game area')
  const mount = createPanelMount(panel, play)
  let signature = ''
  let classic = false
  function forgetSignature() {
    signature = ''
  }
  function render() {
    view.render()
  }
  const shared = { ...options, session, render, forgetSignature }
  const army = createArmyActions(shared)
  const dockActions = createHeroArmyDockActions(
    session,
    army,
    options.onManage,
    troopEquipment,
  )
  const upgradeArmy = createUpgradeAction(session, options.onUpgradeAll)
  const view = createHeroView({
    panel,
    mount,
    session,
    portrait,
    portraitSource,
    dockActions,
    onUpgradeAll: upgradeArmy,
  })
  function markView() {
    root.dataset['heroView'] = classic ? 'classic' : 'mobile'
  }
  function switchView(value) {
    if (value) session.destination = null
    classic = value
    markView()
    mount.toggle(!classic && session.state.mode === 'hero')
    view.refreshDock()
    onViewChange()
  }
  const showClassic = () => switchView(true)
  const parts = { panel, army, swapReturn, showClassic }
  bindPanel(panel, createSheetActions({ ...shared, ...parts }))
  window.addEventListener('goonk-language', () => {
    if (showsTranslatedText(session) && mount.mounted) render()
  })
  return {
    mount,
    view,
    showMobile: () => switchView(false),
    settle(next) {
      if (session.confirming) forgetSignature()
      if (settleState(session, next, swapReturn)) view.forgetScroll()
    },
    show(next) {
      if (next.mode !== 'hero') {
        view.release()
        forgetSignature()
        classic = false
        delete root.dataset['heroView']
        return
      }
      markView()
      mount.toggle(!classic)
      const key = signatureOf(next)
      if (key === signature) return
      signature = key
      render()
    },
  }
}
export function createHeroEquipment({
  root,
  command,
  onViewChange = () => {},
  portrait = () => null,
  portraitSource = () => undefined,
  notify = () => {},
  onManage = () => {},
  onUpgradeAll = () => {},
}) {
  const callbacks = {
    onViewChange,
    portrait,
    portraitSource,
    notify,
    onManage,
    onUpgradeAll,
  }
  const options = { root, command, ...callbacks }
  const session = createHeroSession()
  const troopEquipment = createTroopEquipment({ root, command })
  const deployment = createDeployment(options, () => session.state.mode)
  const { mount, settle, show, showMobile, view } = createHeroSheet(
    options,
    session,
    troopEquipment,
  )
  return {
    showDeployment: deployment.request,
    showMobile,
    showArmy() {
      session.tab = 'army'
      clearSelection(session)
      if (session.state.mode === 'hero') showMobile()
    },
    update(next) {
      deployment.update(next)
      troopEquipment.update(next)
      settle(next)
      deployment.showRequested(next.mode)
      show(next)
    },
    paint(source) {
      if (deployment.paint()) return true
      if (troopEquipment.paint()) return true
      if (!mount.mounted) return false
      if (!document.hidden) view.paint(source)
      return true
    },
  }
}
