import { paintArtifactIcons } from './artifact-icons.mjs'
import { closestTarget } from './closest-target.mjs'
import { createExchangeActions } from './exchange-actions.mjs'
import { clearSelection, createExchangeSession } from './exchange-data.mjs'
import { createExchangeReceipts } from './exchange-receipts.mjs'
import {
  keepSelection,
  panelLabel,
  readExchange,
  resetExchange,
} from './exchange-state.mjs'
import { createExchangeView, paintFaces } from './exchange-view.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
function createPanel(label) {
  const panel = document.createElement('section')
  panel.className = 'hero-exchange-page'
  useScreenComponents(panel)
  panel.setAttribute('aria-label', label)
  return panel
}
function bindPanel(panel, session, onButton) {
  panel.addEventListener('input', ({ target }) => {
    const quantity = '[data-exchange-quantity]'
    if (!(target instanceof HTMLInputElement) || !target.matches(quantity))
      return
    const { validity, valueAsNumber } = target
    session.quantity = Number.isInteger(valueAsNumber) ? valueAsNumber : 0
    const confirm = panel.querySelector('[data-exchange-confirm]')
    if (confirm)
      confirm.disabled =
        !validity.valid || session.quantity < 1 || !session.destination
  })
  panel.addEventListener('click', (event) => {
    const dialog = '[data-ui-material-prompt],dialog.exchange-advice-dialog'
    if (closestTarget(event, dialog)) return
    const button = closestTarget(event, 'button')
    if (button) onButton(button)
  })
}
function createParts({ command, portrait, root }) {
  const session = createExchangeSession()
  const french = getLanguage() === 'fr'
  const screen = { session, french, portrait }
  const play = required(root.querySelector('.mobile-play'), 'game area')
  const panel = createPanel(panelLabel(screen))
  const onButton = (button) => void handleButton(button)
  const view = createExchangeView({ panel, play, screen, onButton })
  const { lockControls, render } = view
  const receipts = createExchangeReceipts({
    session,
    french,
    command,
    lockControls,
    render,
  })
  const parts = { panel, screen, view, receipts }
  const handleButton = createExchangeActions({ ...parts, root, command })
  bindPanel(panel, session, onButton)
  return { ...parts, session }
}
function holdExchange(session, view) {
  view.disposeAdvice()
  session.held = true
  view.lockControls()
}
export function createHeroExchange(options) {
  const parts = createParts(options)
  const { panel, receipts, session, view } = parts
  const { isMounted, render } = view
  let classic = false
  let classicOnly = false
  let signature = ''
  function markView() {
    options.root.dataset['exchangeView'] = classic ? 'classic' : 'mobile'
  }
  function setView(value) {
    classic = value
    if (classic) {
      view.savePosition()
      view.unmount()
    } else view.mount()
    markView()
    options.refresh()
  }
  function leave() {
    receipts.reset()
    resetExchange(session)
    signature = ''
    classic = false
    classicOnly = false
    view.forgetPosition()
    view.unmount()
    delete options.root.dataset['exchangeView']
  }
  return {
    hold({ campaignPending, mode }) {
      if (!session.troopsOnly || !isMounted()) return false
      if (mode !== 'map' || !campaignPending) return false
      holdExchange(session, view)
      return true
    },
    get classic() {
      return classic
    },
    showMobile() {
      if (classicOnly || session.heroes.length !== 2) return
      setView(false)
      render()
    },
    update({ heroExchange, mode, turn }) {
      const heroes = heroExchange?.heroes
      if (mode !== 'hero-exchange' || !heroExchange || heroes?.length !== 2) {
        leave()
        return
      }
      const next = JSON.stringify([turn, heroExchange])
      const { held } = session
      session.held = false
      if (signature === next) {
        if (held) render()
        return
      }
      signature = next
      readExchange(parts, heroExchange, heroes, !!turn)
      classicOnly = !!heroExchange.classicOnly
      if (classicOnly) {
        clearSelection(session)
        setView(true)
        return
      }
      keepSelection(session)
      markView()
      if (classic) return
      view.mount()
      render()
    },
    paint(source) {
      if (!isMounted()) return false
      if (session.held) return true
      paintFaces(panel, session, source)
      paintArtifactIcons(panel)
      return true
    },
  }
}
