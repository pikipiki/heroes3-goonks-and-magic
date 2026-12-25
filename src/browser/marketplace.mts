import { readMarket } from './engine/state-check.mjs'
import { createMarketSession } from './market-actions.mjs'
import { required } from './required-value.mjs'
import { resourceIconURL } from './resources.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showMarket } from './ui/mui-runtime.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MarketActions, MarketSession } from './market-actions.types.mjs'
import type { ResourceDescriptor } from './resources.mjs'

export interface MarketServices {
  readonly state: MarketSession['state']
  readonly send: SendOrder
  readonly actions: MarketActions
  readonly sections: MarketSession['sections']
  readonly pictureOf: (resource: ResourceDescriptor) => string
  readonly showClassic: () => void
}

export interface MarketplaceOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
  readonly refresh: () => void
}

export interface Marketplace {
  readonly active: boolean
  readonly classic: boolean
  readonly showMobile: () => void
  readonly update: (frame: MarketFrame) => void
}

interface MarketFrame {
  readonly mode?: string
}

const MARKET_MODE = 'market'
const TITLE_ID = 'market-title'

function pictureOf(resource: ResourceDescriptor): string {
  return resourceIconURL(resource, window.goonkAssetURLs)
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'market-page'
  panel.setAttribute('aria-labelledby', TITLE_ID)

  return panel
}

function closePanel(panel: HTMLElement): void {
  if (!panel.isConnected) {
    return
  }

  required(useModalBoundary(panel), 'market boundary').setOpen(false)
  disposeMaterialRoot(panel, false)
  panel.remove()
}

export function createMarketplace({
  root,
  command,
  refresh,
}: MarketplaceOptions): Marketplace {
  const panel = createPanel()
  const session = createMarketSession(command)
  const { state, actions, sections } = session
  let classic = false
  let signature = ''

  const services: MarketServices = {
    state,
    send: command,
    actions,
    sections,
    pictureOf,
    showClassic,
  }

  function open(): void {
    root.dataset['marketView'] = 'mobile'

    if (panel.isConnected) {
      return
    }

    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showMarket(panel, services)
    useScreenComponents(panel)
  }

  function showClassic(): void {
    classic = true
    root.dataset['marketView'] = 'classic'
    actions.showBank(false)
    closePanel(panel)
    refresh()
  }

  function showMobile(): void {
    classic = false
    open()
    refresh()
  }

  function leave(): void {
    closePanel(panel)
    session.forget()
    classic = false
    signature = ''
    delete root.dataset['marketView']
  }

  function receive(frame: MarketFrame): void {
    const market = readMarket(frame)
    const next = JSON.stringify(market)

    if (market && next !== signature) {
      signature = next
      session.receive(market)
    }
  }

  function update(frame: MarketFrame): void {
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
