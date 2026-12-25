import { readMarket } from './engine/state-check.mjs'
import { createMarketSession } from './market-actions.mjs'
import { required } from './required-value.mjs'
import { resourceIconURL } from './resources.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showMarket } from './ui/mui-runtime.mjs'
const MARKET_MODE = 'market'
const TITLE_ID = 'market-title'
function pictureOf(resource) {
  return resourceIconURL(resource, window.goonkAssetURLs)
}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'market-page'
  panel.setAttribute('aria-labelledby', TITLE_ID)
  return panel
}
function closePanel(panel) {
  if (!panel.isConnected) {
    return
  }
  required(useModalBoundary(panel), 'market boundary').setOpen(false)
  disposeMaterialRoot(panel, false)
  panel.remove()
}
export function createMarketplace({ root, command, refresh }) {
  const panel = createPanel()
  const session = createMarketSession(command)
  const { state, actions, sections } = session
  let classic = false
  let signature = ''
  const services = {
    state,
    send: command,
    actions,
    sections,
    pictureOf,
    showClassic,
  }
  function open() {
    root.dataset['marketView'] = 'mobile'
    if (panel.isConnected) {
      return
    }
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showMarket(panel, services)
    useScreenComponents(panel)
  }
  function showClassic() {
    classic = true
    root.dataset['marketView'] = 'classic'
    actions.showBank(false)
    closePanel(panel)
    refresh()
  }
  function showMobile() {
    classic = false
    open()
    refresh()
  }
  function leave() {
    closePanel(panel)
    session.forget()
    classic = false
    signature = ''
    delete root.dataset['marketView']
  }
  function receive(frame) {
    const market = readMarket(frame)
    const next = JSON.stringify(market)
    if (market && next !== signature) {
      signature = next
      session.receive(market)
    }
  }
  function update(frame) {
    if (frame.mode !== MARKET_MODE) {
      leave()
      return
    }
    receive(frame)
    if (!classic) {
      open()
    }
  }
  return {
    showMobile,
    update,
    get active() {
      return panel.isConnected
    },
    get classic() {
      return classic
    },
  }
}
