import { heroOrders } from './engine/hero-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  choiceOf,
  mithrilInformationMarkup,
  renderMithrilOffers,
} from './mithril-offers.mjs'
import type { MithrilData } from './mithril-offers.mjs'
import { required } from './required-value.mjs'
import {
  createPanelMount,
  createUIElement,
  dismissMithrilAction,
  renderMarkup,
  useScreenComponents,
} from './ui/material-components.mjs'

export { renderMithrilOffers }

interface MithrilState {
  readonly mode?: string
  readonly turn?: boolean
  readonly mithrilEnabled?: boolean
  readonly mithrilDisplayEnabled?: boolean
  readonly mithril?: MithrilData | null
}

interface MithrilOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
}

interface PendingPurchase {
  readonly revision: number
  readonly kind: number | undefined
}

const exploreKind = 6

if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./ui/mithril-layout.css', import.meta.url).href
  document.head.append(link)
}

const isAvailable = (state: MithrilState) =>
  state.mithrilEnabled || state.mithrilDisplayEnabled

function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'mithril-panel'
  useScreenComponents(panel)
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', 'mithril-title')
  renderMarkup(
    panel,
    '<header><h2 id="mithril-title">Mithril</h2><button data-mithril-close aria-label="Fermer">✕</button></header><div class="mithril-content"></div>',
  )

  return panel
}

function createContent(panel: HTMLElement) {
  let signature = ''
  let pricesOpen = false
  const selectedTerrains: Record<string, number> = {}

  function draw(state: MithrilState, mithril: MithrilData, pending: boolean) {
    const content = required(
      panel.querySelector('.mithril-content'),
      'Mithril content',
    )
    const scroll = content.scrollTop
    const information = mithrilInformationMarkup(
      mithril.information,
      pricesOpen,
    )
    required(
      panel.querySelector('[data-mithril-close]'),
      'Mithril close button',
    ).setAttribute('aria-label', getLanguage() === 'fr' ? 'Fermer' : 'Close')
    const offers = state.mithrilEnabled
      ? renderMithrilOffers(mithril, {
          pending,
          canAct: state.turn,
          selectedTerrains,
        })
      : ''
    renderMarkup(content, information + offers)
    content.scrollTop = scroll
  }

  return {
    invalidate() {
      signature = ''
    },
    togglePrices() {
      pricesOpen = !pricesOpen
    },
    selectTerrain({ dataset, value }: HTMLSelectElement) {
      selectedTerrains[String(dataset['mithrilTerrain'])] = Number(value)
    },
    render(
      state: MithrilState,
      mithril: MithrilData,
      revision: number | undefined,
    ) {
      const next = JSON.stringify([
        mithril,
        state.turn,
        revision,
        getLanguage(),
        selectedTerrains,
        pricesOpen,
      ])
      if (signature === next) return

      signature = next
      draw(state, mithril, revision !== undefined)
    },
  }
}

interface PanelActions {
  readonly close: () => void
  readonly redraw: () => void
  readonly isPending: () => boolean
  readonly purchase: (button: HTMLButtonElement) => void
}

function bindPanel(
  panel: HTMLElement,
  content: ReturnType<typeof createContent>,
  { close, isPending, purchase, redraw }: PanelActions,
) {
  panel.addEventListener('change', (event) => {
    const select = closestTarget<HTMLSelectElement>(
      event,
      '[data-mithril-terrain]',
    )
    if (!select || select.disabled) return

    content.selectTerrain(select)
    redraw()
  })
  panel.addEventListener('click', (event) => {
    if (closestTarget(event, '[data-mithril-close]')) {
      close()

      return
    }

    if (closestTarget(event, '[data-mithril-prices]')) {
      content.togglePrices()
      redraw()

      return
    }

    const buy = closestTarget<HTMLButtonElement>(event, '[data-mithril-buy]')
    if (buy && !buy.disabled && !isPending()) purchase(buy)
  })
}

export function createMithrilEnhancements({ root, command }: MithrilOptions) {
  const button = createUIElement('button')
  button.dataset['mithrilOpen'] = ''
  button.textContent = 'Mithril'
  dismissMithrilAction(root, button)
  const panel = createPanel()
  const mount = createPanelMount(panel, root)
  const content = createContent(panel)
  let open = false
  let state: MithrilState = {}
  let pending: PendingPurchase | null = null

  function close() {
    open = false
    pending = null
    mount.hide()
    root.dataset['mithrilOpen'] = 'false'
    heroOrders.showMithrilPanel(command, false)
  }

  function render() {
    if (!open || !state.mithril) return

    mount.show()
    content.render(state, state.mithril, pending?.revision)
  }

  function redraw() {
    content.invalidate()
    render()
  }

  function purchase({ dataset }: HTMLButtonElement) {
    const site = Number(dataset['mithrilBuy'])
    const choice = Number(dataset['mithrilChoice'])
    const revision = state.mithril?.revision ?? 0
    const offer = state.mithril?.offers?.find(
      (row) => row.id === site && choiceOf(row) === choice,
    )
    pending = { revision, kind: offer?.kind }
    heroOrders.improveArtifact(command, site, choice, revision)
    redraw()
  }

  function settlePurchase({ mithril }: MithrilState) {
    if (!pending || mithril?.revision === pending.revision) return false

    const { kind, revision } = pending
    pending = null

    return kind === exploreKind && Number(mithril?.revision) > revision
  }

  function placeButton() {
    if (!isAvailable(state) || state.mode !== 'map')
      dismissMithrilAction(root, button)
    else if (!button.parentNode)
      required(root.querySelector('.scene-tools'), 'scene tools').append(button)
  }

  button.addEventListener('click', () => {
    open = true
    content.invalidate()
    root.dataset['mithrilOpen'] = 'true'
    heroOrders.showMithrilPanel(command, true)
  })

  const isPending = () => !!pending

  bindPanel(panel, content, { close, isPending, purchase, redraw })

  return {
    update(next: MithrilState) {
      state = next
      placeButton()
      const unavailable = next.mode !== 'map' || !isAvailable(next)
      if ((open && unavailable) || settlePurchase(next)) close()
      else render()
    },
    get active() {
      return open
    },
  }
}
