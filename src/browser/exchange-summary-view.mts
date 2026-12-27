import { heroAt, isTroop, showsTroops } from './exchange-data.mjs'
import { instructionText } from './exchange-instruction.mjs'
import { slotName } from './exchange-slot-markup.mjs'
import { plainGameText } from './game-text.mjs'
import { required } from './required-value.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { readMessage, showExchangeSummary } from './ui/mui-runtime.mjs'

import type { ExchangeRouteLineProps } from '../components/hero/ExchangeRouteLine/ExchangeRouteLine.types.js'
import type { ExchangeSession } from './exchange-data.mjs'
import type { DrawnExchange } from './exchange-slot-markup.mjs'
import type { ExchangeSummaryView } from './exchange-summary-view.types.mjs'

function readHeroName(session: ExchangeSession, side: number): string {
  return heroAt(session, side).name ?? ''
}

function readRoute(screen: DrawnExchange): ExchangeRouteLineProps | undefined {
  const { choice, session } = screen
  const { swap, target } = choice
  const { destination, source } = session
  if (!source || !destination) {
    return undefined
  }

  if (!target) {
    return undefined
  }

  const sourceName = readHeroName(session, source.side)
  const destinationName = readHeroName(session, destination.side)
  const direction = swap ? 'swap' : 'transfer'
  const showsPlace = target.name || !showsTroops(session)
  const placeLabel = showsPlace
    ? target.name || slotName(screen, target)
    : undefined

  return { sourceName, destinationName, direction, placeLabel }
}

function readStatus(screen: DrawnExchange): string {
  const { session } = screen
  if (!session.confirmFinish) {
    return session.message || instructionText(screen)
  }

  const language = screen.french ? 'fr' : 'en'
  const introduction = readMessage('exchange.finishWithoutUnits', language)
  const waiting = heroAt(session, 0)
    .roster.filter(isTroop)
    .map(({ count, name }) => `${name} × ${count}`)
  const list = waiting.join(', ')

  return introduction + list
}

function readSummary(screen: DrawnExchange): ExchangeSummaryView {
  const { item: selectedAsset, target } = screen.choice
  const count = showsTroops(screen.session) ? ` × ${selectedAsset?.count}` : ''
  const name = selectedAsset?.name ?? ''
  const titleLabel = selectedAsset ? name + count : undefined
  const description = !target && selectedAsset?.description
  const descriptionLabel = description ? plainGameText(description) : undefined
  const route = readRoute(screen)
  const statusLabel = readStatus(screen)

  return { titleLabel, descriptionLabel, route, statusLabel }
}

export function mountExchangeSummary(
  panel: HTMLElement,
  screen: DrawnExchange,
): void {
  const detail = required(
    panel.querySelector('.exchange-detail'),
    'exchange detail',
  )
  const host = createUIElement('div')
  host.classList.add('exchange-detail__summary-host')
  detail.prepend(host)
  showExchangeSummary(host, readSummary(screen))
}
