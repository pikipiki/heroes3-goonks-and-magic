import { exchangeControlNodes } from './exchange-control-nodes.mjs'
import { showsTroops } from './exchange-data.mjs'
import { sideNode } from './exchange-side-source.mjs'
import { createButtonSource } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { ExchangeToolbarProps } from '../components/exchange/ExchangeToolbar/ExchangeToolbar.types.js'
import type { DrawnExchange } from './exchange-inventory-source.types.mjs'

function titleText(screen: DrawnExchange): string {
  const language = screen.french ? 'fr' : 'en'
  const { garrison, joining, troopsOnly } = screen.session
  if (joining) {
    return readMessage('exchange.makeRoom', language)
  }

  if (!troopsOnly) {
    return readMessage('exchange.heroExchange', language)
  }

  const titleKey = garrison ? 'exchange.leaveGuards' : 'exchange.arrangeArmy'

  return readMessage(titleKey, language)
}

export function exchangeToolbarView(
  screen: DrawnExchange,
): ExchangeToolbarProps {
  const { confirmFinish, troopsOnly, pending } = screen.session
  const title = titleText(screen)
  if (confirmFinish) {
    return { title }
  }

  const language = screen.french ? 'fr' : 'en'
  const labelKey = troopsOnly ? 'exchange.finishArrangement' : 'exchange.close'
  const label = readMessage(labelKey, language)
  const close = { label, disabled: Boolean(pending) }

  return { title, close }
}

function exchangeTab(
  tabName: 'equipment' | 'troops',
  label: string,
  selected: boolean,
  locked: boolean,
): HTMLButtonElement {
  const button = createButtonSource(locked)
  button.type = 'button'
  button.dataset['exchangeTab'] = tabName
  button.dataset['exchangeFocus'] = tabName
  button.setAttribute('aria-pressed', String(selected))
  button.textContent = label

  return button
}

function exchangeTabs(screen: DrawnExchange): HTMLElement | null {
  const { session } = screen
  if (session.troopsOnly) {
    return null
  }

  const language = screen.french ? 'fr' : 'en'
  const wrapper = document.createElement('nav')
  wrapper.className = 'ui-vertical-tabs exchange-tabs'
  wrapper.setAttribute('data-ui-tabs', '')
  wrapper.dataset['indicatorSide'] = 'left'
  wrapper.setAttribute('aria-label', readMessage('exchange.type', language))
  const troops = showsTroops(session)
  const locked = Boolean(session.pending)
  const equipment = readMessage('exchange.equipment', language)
  const army = readMessage('exchange.army', language)
  wrapper.append(
    exchangeTab('equipment', equipment, !troops, locked),
    exchangeTab('troops', army, troops, locked),
  )

  return wrapper
}

export function exchangeSheetSource(screen: DrawnExchange): HTMLElement[] {
  const { choice, session } = screen
  const heading = document.createElement('header')
  heading.className = 'exchange-toolbar'
  const children: HTMLElement[] = [heading]
  const tabs = exchangeTabs(screen)
  if (tabs) {
    children.push(tabs)
  }

  if (session.joining && !choice.target) {
    const help = document.createElement('p')
    help.className = 'exchange-joining-help'
    const language = screen.french ? 'fr' : 'en'
    help.textContent = readMessage('exchange.helpJoining', language)
    children.push(help)
  }

  const inventories = document.createElement('div')
  inventories.className = 'exchange-inventories'
  inventories.append(
    ...session.heroes.map((hero, side) => sideNode(screen, hero, side)),
  )
  const footer = document.createElement('footer')
  footer.className = 'exchange-detail'
  footer.append(...exchangeControlNodes(screen))
  children.push(inventories, footer)

  return children
}
