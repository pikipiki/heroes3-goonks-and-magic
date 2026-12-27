import { closestTarget } from './closest-target.mjs'
import {
  openCreatureAdviceDialog,
  removeAdviceDialog,
} from './creature-advice-dialog.mjs'
import {
  canDismissTroop,
  canSplit,
  readChoice,
  showsTroops,
} from './exchange-data.mjs'
import {
  exchangeSheetSource,
  exchangeToolbarView,
} from './exchange-sheet-markup.mjs'
import { translate } from './exchange-slot-markup.mjs'
import { mountExchangeSummary } from './exchange-summary-view.mjs'
import { required } from './required-value.mjs'
import {
  createPopupMenu,
  createUIElement,
  renderPreparedNodes,
} from './ui/material-components.mjs'
import { showExchangeToolbar } from './ui/mui-runtime.mjs'
import { clearRenderedNodes } from './ui/render.mjs'
const sideSelector = '.exchange-inventories > section'
const gridSelector = '.exchange-troop-grid'
const scrollsOf = (panel, selector) =>
  [...panel.querySelectorAll(selector)].map(({ scrollTop }) => scrollTop)
const readPosition = (panel) => ({
  scroll: panel.querySelector('.exchange-inventories')?.scrollTop || 0,
  sideScrolls: scrollsOf(panel, sideSelector),
  gridScrolls: scrollsOf(panel, gridSelector),
})
function restoreScrolls(panel, selector, scrolls) {
  panel.querySelectorAll(selector).forEach((element, index) => {
    const scroll = scrolls[index]
    if (scroll) element.scrollTop = scroll
  })
}
function restorePosition(panel, position) {
  required(
    panel.querySelector('.exchange-inventories'),
    'exchange inventories',
  ).scrollTop = position.scroll
  restoreScrolls(panel, sideSelector, position.sideScrolls)
  restoreScrolls(panel, gridSelector, position.gridScrolls)
}
function focusedSelector(panel) {
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || !panel.contains(active)) return null
  const { exchangeFocus, exchangeSlot } = active.dataset
  if (exchangeFocus) return `[data-exchange-focus="${exchangeFocus}"]`
  return exchangeSlot ? `[data-exchange-slot="${exchangeSlot}"]` : null
}
function menuItem(label, name, disabled, className = '') {
  const button = createUIElement('button', { className })
  button.type = 'button'
  button.textContent = label
  button.setAttribute(`data-exchange-${name}`, '')
  button.setAttribute('data-exchange-focus', name)
  if (disabled) button.disabled = true
  return button
}
function menuItems(screen) {
  const { choice, session } = screen
  const busy = !!session.pending
  const hero = session.heroes.find(
    (entry, side) => side === session.source?.side,
  )
  const items = [
    menuItem(translate(screen, 'Fiche', 'Details'), 'details', busy),
  ]
  if (canSplit(session, choice))
    items.push(menuItem(translate(screen, 'Scinder', 'Split'), 'split', busy))
  if (hero?.owned) {
    const label = translate(screen, 'Faire partir', 'Dismiss')
    const refused = !canDismissTroop(session, hero, choice.item)
    items.push(menuItem(label, 'dismiss', refused, 'danger'))
  }
  return items
}
function openActions(panel, screen, onButton) {
  const anchor = panel.querySelector('[data-exchange-actions]')
  if (!anchor) return null
  const menu = createPopupMenu({
    anchor,
    container: panel,
    placement: 'top-end',
    className: 'exchange-actions-menu',
    label: () => translate(screen, 'Actions sur la troupe', 'Unit actions'),
  })
  menu.setItems(menuItems(screen))
  menu.list.addEventListener('click', (event) => {
    const button = closestTarget(event, 'button')
    if (!button) return
    event.stopPropagation()
    onButton(button)
  })
  return menu
}
function paintFace(face, source, area) {
  const across = source.width
  const down = source.height
  required(face.getContext('2d'), 'portrait canvas').drawImage(
    source,
    (area.x * across) / 800,
    (area.y * down) / 600,
    (area.w * across) / 800,
    (area.h * down) / 600,
    0,
    0,
    48,
    56,
  )
}
export function paintFaces(panel, { heroes }, source) {
  const faces = panel.querySelectorAll('[data-exchange-face]')
  for (const face of faces) {
    const hero = heroes[Number(face.dataset['exchangeFace'])]
    const { portrait } = required(hero, 'exchange hero')
    if (portrait?.w) paintFace(face, source, portrait)
  }
}
function createAdvice(panel, screen) {
  let adviceDialog = null
  function dispose() {
    if (adviceDialog) {
      removeAdviceDialog(adviceDialog)
      adviceDialog = null
    }
  }
  return {
    dispose,
    show({ select, ...options }) {
      dispose()
      const dialog = openCreatureAdviceDialog({
        ...options,
        container: panel,
        fr: screen.french,
        select: select && {
          label: translate(
            screen,
            'Sélectionner cet échange',
            'Select this swap',
          ),
          onSelect: select,
        },
      })
      adviceDialog = dialog
      dialog.addEventListener(
        'close',
        () => {
          if (adviceDialog === dialog) adviceDialog = null
        },
        { once: true },
      )
    },
  }
}
export function createExchangeView({ onButton, panel, play, screen }) {
  const { session } = screen
  let actionsMenu = null
  let savedPosition = null
  const advice = createAdvice(panel, screen)
  const isMounted = () => panel.isConnected
  function disposeActions() {
    actionsMenu?.dispose()
    actionsMenu = null
  }
  function lockControls() {
    const controls = panel.querySelectorAll('button,input')
    for (const control of controls) control.disabled = true
  }
  return {
    isMounted,
    lockControls,
    disposeAdvice: advice.dispose,
    mount() {
      if (!isMounted()) play.append(panel)
    },
    unmount() {
      advice.dispose()
      disposeActions()
      if (panel.firstChild) clearRenderedNodes(panel)
      panel.remove()
    },
    savePosition() {
      if (isMounted()) savedPosition = readPosition(panel)
    },
    forgetPosition() {
      savedPosition = null
    },
    showAdvice: advice.show,
    render() {
      if (!isMounted()) return
      advice.dispose()
      const drawn = { ...screen, choice: readChoice(session) }
      panel.dataset['armyView'] = String(showsTroops(session))
      panel.dataset['joining'] = String(session.joining)
      const position = savedPosition ?? readPosition(panel)
      savedPosition = null
      const focused = focusedSelector(panel)
      disposeActions()
      renderPreparedNodes(panel, exchangeSheetSource(drawn))
      const toolbar = required(
        panel.querySelector('.exchange-toolbar'),
        'exchange toolbar',
      )
      showExchangeToolbar(toolbar, exchangeToolbarView(drawn))
      mountExchangeSummary(panel, drawn)
      actionsMenu = openActions(panel, drawn, onButton)
      restorePosition(panel, position)
      const previous = focused ? panel.querySelector(focused) : null
      if (previous && !previous.disabled)
        previous.focus({ preventScroll: true })
      if (session.closing || session.held) lockControls()
    },
  }
}
