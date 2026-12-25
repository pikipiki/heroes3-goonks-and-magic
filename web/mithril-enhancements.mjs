import { heroOrders } from './engine/hero-orders.mjs'
import { readMithril } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import {
  createPanelMount,
  createUIElement,
  dismissMithrilAction,
  useScreenComponents,
} from './ui/material-components.mjs'
import { disposeMaterialRoot, showMithril } from './ui/mui-runtime.mjs'
const EXPLORE_KIND = 6
const PANEL_LAYOUT = './ui/mithril-layout.css'
const FIRST_SESSION = {
  panel: { mithril: { revision: 0, amount: 0 } },
  pending: false,
  pricesOpen: false,
  selectedTerrains: {},
}
function loadPanelLayout() {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL(PANEL_LAYOUT, import.meta.url).href
  document.head.append(link)
}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'mithril-panel'
  return panel
}
function createOpenButton() {
  const button = createUIElement('button')
  button.dataset['mithrilOpen'] = ''
  button.textContent = 'Mithril'
  return button
}
function isAvailable(frame) {
  const { mode, mithrilEnabled, mithrilDisplayEnabled } = frame
  return mode === 'map' && Boolean(mithrilEnabled || mithrilDisplayEnabled)
}
function createPurchases(command) {
  const state = createStateStore(FIRST_SESSION)
  let purchased = null
  function change(changes) {
    state.publish({ ...state.read(), ...changes })
  }
  function togglePrices() {
    change({ pricesOpen: !state.read().pricesOpen })
  }
  function selectTerrain(townId, terrain) {
    const { selectedTerrains } = state.read()
    change({ selectedTerrains: { ...selectedTerrains, [townId]: terrain } })
  }
  function purchase({ id: siteId, choice, kind }) {
    const { revision } = state.read().panel.mithril
    if (purchased) {
      return
    }
    purchased = { revision, kind }
    change({ pending: true })
    heroOrders.improveArtifact(command, siteId, choice, revision)
  }
  function forget() {
    purchased = null
    change({ pending: false })
  }
  function receive(panel) {
    const { revision } = panel.mithril
    const settled = purchased?.revision === revision ? null : purchased
    if (settled) {
      forget()
    }
    change({ panel })
    return settled?.kind === EXPLORE_KIND && revision > settled.revision
  }
  return { state, togglePrices, selectTerrain, purchase, forget, receive }
}
function createPanelView(root, services) {
  const panel = createPanel()
  const mount = createPanelMount(panel, root)
  function show() {
    if (!mount.mounted) {
      mount.show()
      showMithril(panel, services)
      useScreenComponents(panel)
    }
  }
  function hide() {
    if (mount.mounted) {
      mount.hide()
      disposeMaterialRoot(panel, false)
    }
  }
  return { show, hide }
}
loadPanelLayout()
export function createMithrilEnhancements({ root, command }) {
  const button = createOpenButton()
  const { state, forget, receive, ...choices } = createPurchases(command)
  const view = createPanelView(root, { state, actions: { ...choices, close } })
  let isOpen = false
  let signature = ''
  function close() {
    isOpen = false
    signature = ''
    root.dataset['mithrilOpen'] = 'false'
    view.hide()
    forget()
    heroOrders.showMithrilPanel(command, false)
  }
  function open() {
    isOpen = true
    root.dataset['mithrilOpen'] = 'true'
    heroOrders.showMithrilPanel(command, true)
  }
  function placeButton(frame) {
    if (!isAvailable(frame)) {
      dismissMithrilAction(root, button)
    } else if (!button.parentNode) {
      required(root.querySelector('.scene-tools'), 'scene tools').append(button)
    }
  }
  function display({ turn, mithrilEnabled, mithril }) {
    const next = JSON.stringify({ turn, mithrilEnabled, mithril })
    if (next === signature) {
      return
    }
    const panel = readMithril(JSON.parse(next))
    signature = next
    if (panel && receive(panel)) {
      close()
    } else if (panel) {
      view.show()
    }
  }
  function update(frame) {
    placeButton(frame)
    if (!isOpen) {
      return
    }
    if (!isAvailable(frame)) {
      close()
    } else if (frame.mithril) {
      display(frame)
    }
  }
  dismissMithrilAction(root, button)
  button.addEventListener('click', open)
  return {
    get active() {
      return isOpen
    },
    update,
  }
}
