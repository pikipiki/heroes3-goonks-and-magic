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
import type { MithrilOffer, MithrilState } from './engine/mithril-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'

export interface MithrilSession {
  readonly panel: MithrilState
  readonly pending: boolean
  readonly pricesOpen: boolean
  readonly selectedTerrains: Readonly<Record<number, number>>
}

export interface MithrilActions {
  readonly togglePrices: () => void
  readonly selectTerrain: (townId: number, terrain: number) => void
  readonly purchase: (offer: MithrilOffer) => void
  readonly close: () => void
}

export interface MithrilServices {
  readonly state: StateSource<MithrilSession>
  readonly actions: MithrilActions
}

export interface MithrilFrame {
  readonly mode?: string
  readonly turn?: unknown
  readonly mithrilEnabled?: unknown
  readonly mithrilDisplayEnabled?: unknown
  readonly mithril?: unknown
}

export interface MithrilOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
}

export interface MithrilEnhancements {
  readonly active: boolean
  readonly update: (frame: MithrilFrame) => void
}

interface PendingPurchase {
  readonly revision: number
  readonly kind: number
}

interface Purchases extends Omit<MithrilActions, 'close'> {
  readonly state: StateSource<MithrilSession>
  readonly forget: () => void
  readonly receive: (panel: MithrilState) => boolean
}

interface PanelView {
  readonly show: () => void
  readonly hide: () => void
}

const EXPLORE_KIND = 6
const PANEL_LAYOUT = './ui/mithril-layout.css'

const FIRST_SESSION: MithrilSession = {
  panel: { mithril: { revision: 0, amount: 0 } },
  pending: false,
  pricesOpen: false,
  selectedTerrains: {},
}

function loadPanelLayout(): void {
  const link = document.createElement('link')

  link.rel = 'stylesheet'
  link.href = new URL(PANEL_LAYOUT, import.meta.url).href
  document.head.append(link)
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'mithril-panel'

  return panel
}

function createOpenButton(): HTMLButtonElement {
  const button = createUIElement('button')

  button.dataset['mithrilOpen'] = ''
  button.textContent = 'Mithril'

  return button
}

function isAvailable(frame: MithrilFrame): boolean {
  const { mode, mithrilEnabled, mithrilDisplayEnabled } = frame

  return mode === 'map' && Boolean(mithrilEnabled || mithrilDisplayEnabled)
}

function createPurchases(command: SendOrder): Purchases {
  const state = createStateStore(FIRST_SESSION)
  let purchased: PendingPurchase | null = null

  function change(changes: Partial<MithrilSession>): void {
    state.publish({ ...state.read(), ...changes })
  }

  function togglePrices(): void {
    change({ pricesOpen: !state.read().pricesOpen })
  }

  function selectTerrain(townId: number, terrain: number): void {
    const { selectedTerrains } = state.read()

    change({ selectedTerrains: { ...selectedTerrains, [townId]: terrain } })
  }

  function purchase({ id: siteId, choice, kind }: MithrilOffer): void {
    const { revision } = state.read().panel.mithril

    if (purchased) {
      return
    }

    purchased = { revision, kind }
    change({ pending: true })
    heroOrders.improveArtifact(command, siteId, choice, revision)
  }

  function forget(): void {
    purchased = null
    change({ pending: false })
  }

  function receive(panel: MithrilState): boolean {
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

function createPanelView(
  root: HTMLElement,
  services: MithrilServices,
): PanelView {
  const panel = createPanel()
  const mount = createPanelMount(panel, root)

  function show(): void {
    if (!mount.mounted) {
      mount.show()
      showMithril(panel, services)
      useScreenComponents(panel)
    }
  }

  function hide(): void {
    if (mount.mounted) {
      mount.hide()
      disposeMaterialRoot(panel, false)
    }
  }

  return { show, hide }
}

loadPanelLayout()

export function createMithrilEnhancements({
  root,
  command,
}: MithrilOptions): MithrilEnhancements {
  const button = createOpenButton()
  const { state, forget, receive, ...choices } = createPurchases(command)
  const view = createPanelView(root, { state, actions: { ...choices, close } })
  let isOpen = false
  let signature = ''

  function close(): void {
    isOpen = false
    signature = ''
    root.dataset['mithrilOpen'] = 'false'
    view.hide()
    forget()
    heroOrders.showMithrilPanel(command, false)
  }

  function open(): void {
    isOpen = true
    root.dataset['mithrilOpen'] = 'true'
    heroOrders.showMithrilPanel(command, true)
  }

  function placeButton(frame: MithrilFrame): void {
    if (!isAvailable(frame)) {
      dismissMithrilAction(root, button)
    } else if (!button.parentNode) {
      required(root.querySelector('.scene-tools'), 'scene tools').append(button)
    }
  }

  function display({ turn, mithrilEnabled, mithril }: MithrilFrame): void {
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

  function update(frame: MithrilFrame): void {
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
    get active(): boolean {
      return isOpen
    },
    update,
  }
}
