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

import type { ExchangeSession } from './exchange-data.mjs'
import type { DrawnExchange, ExchangeScreen } from './exchange-slot-markup.mjs'
import type { PortraitArea } from './hero-sheet-data.mjs'

interface ViewPosition {
  readonly scroll: number
  readonly sideScrolls: readonly number[]
  readonly gridScrolls: readonly number[]
}

interface ViewOptions {
  readonly panel: HTMLElement
  readonly play: Element
  readonly screen: ExchangeScreen
  readonly onButton: (button: HTMLButtonElement) => void
}

type AdviceOptions = Omit<
  Parameters<typeof openCreatureAdviceDialog>[0],
  'container' | 'fr' | 'select'
> & { readonly select: (() => void) | null }

const sideSelector = '.exchange-inventories > section'
const gridSelector = '.exchange-troop-grid'

const scrollsOf = (panel: HTMLElement, selector: string) =>
  [...panel.querySelectorAll(selector)].map(({ scrollTop }) => scrollTop)

const readPosition = (panel: HTMLElement): ViewPosition => ({
  scroll: panel.querySelector('.exchange-inventories')?.scrollTop || 0,
  sideScrolls: scrollsOf(panel, sideSelector),
  gridScrolls: scrollsOf(panel, gridSelector),
})

function restoreScrolls(
  panel: HTMLElement,
  selector: string,
  scrolls: readonly number[],
) {
  panel.querySelectorAll(selector).forEach((element, index) => {
    const scroll = scrolls[index]
    if (scroll) element.scrollTop = scroll
  })
}

function restorePosition(panel: HTMLElement, position: ViewPosition) {
  required(
    panel.querySelector('.exchange-inventories'),
    'exchange inventories',
  ).scrollTop = position.scroll
  restoreScrolls(panel, sideSelector, position.sideScrolls)
  restoreScrolls(panel, gridSelector, position.gridScrolls)
}

function focusedSelector(panel: HTMLElement) {
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || !panel.contains(active)) return null

  const { exchangeFocus, exchangeSlot } = active.dataset
  if (exchangeFocus) return `[data-exchange-focus="${exchangeFocus}"]`

  return exchangeSlot ? `[data-exchange-slot="${exchangeSlot}"]` : null
}

function menuItem(
  label: string,
  name: string,
  disabled: boolean,
  className = '',
) {
  const button = createUIElement('button', { className })
  button.type = 'button'
  button.textContent = label
  button.setAttribute(`data-exchange-${name}`, '')
  button.setAttribute('data-exchange-focus', name)
  if (disabled) button.disabled = true

  return button
}

function menuItems(screen: DrawnExchange) {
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

function openActions(
  panel: HTMLElement,
  screen: DrawnExchange,
  onButton: ViewOptions['onButton'],
) {
  const anchor = panel.querySelector<HTMLButtonElement>(
    '[data-exchange-actions]',
  )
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
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button) return

    event.stopPropagation()
    onButton(button)
  })

  return menu
}

function paintFace(
  face: HTMLCanvasElement,
  source: HTMLCanvasElement,
  area: PortraitArea,
) {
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

export function paintFaces(
  panel: HTMLElement,
  { heroes }: ExchangeSession,
  source: HTMLCanvasElement,
) {
  const faces = panel.querySelectorAll<HTMLCanvasElement>(
    '[data-exchange-face]',
  )
  for (const face of faces) {
    const hero = heroes[Number(face.dataset['exchangeFace'])]
    const { portrait } = required(hero, 'exchange hero')
    if (portrait?.w) paintFace(face, source, portrait)
  }
}

function createAdvice(panel: HTMLElement, screen: ExchangeScreen) {
  let adviceDialog: HTMLDialogElement | null = null

  function dispose() {
    if (adviceDialog) {
      removeAdviceDialog(adviceDialog)
      adviceDialog = null
    }
  }

  return {
    dispose,
    show({ select, ...options }: AdviceOptions) {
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

export function createExchangeView({
  onButton,
  panel,
  play,
  screen,
}: ViewOptions) {
  const { session } = screen
  let actionsMenu: ReturnType<typeof createPopupMenu> | null = null
  let savedPosition: ViewPosition | null = null
  const advice = createAdvice(panel, screen)

  const isMounted = () => panel.isConnected

  function disposeActions() {
    actionsMenu?.dispose()
    actionsMenu = null
  }

  function lockControls() {
    const controls = panel.querySelectorAll<
      HTMLButtonElement | HTMLInputElement
    >('button,input')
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
      const previous = focused
        ? panel.querySelector<HTMLButtonElement>(focused)
        : null
      if (previous && !previous.disabled)
        previous.focus({ preventScroll: true })

      if (session.closing || session.held) lockControls()
    },
  }
}

export type ExchangeView = ReturnType<typeof createExchangeView>
