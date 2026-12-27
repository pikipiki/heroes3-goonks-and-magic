import { heroAt, isTroop, showsTroops } from './exchange-data.mjs'
import { instructionText } from './exchange-instruction.mjs'
import { slotName } from './exchange-slot-markup.mjs'
import { plainGameText } from './game-text.mjs'
import { required } from './required-value.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { readMessage, showExchangeSummary } from './ui/mui-runtime.mjs'
function readHeroName(session, side) {
  return heroAt(session, side).name ?? ''
}
function readRoute(screen) {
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
function readStatus(screen) {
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
function readSummary(screen) {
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
export function mountExchangeSummary(panel, screen) {
  const detail = required(
    panel.querySelector('.exchange-detail'),
    'exchange detail',
  )
  const host = createUIElement('div')
  host.classList.add('exchange-detail__summary-host')
  detail.prepend(host)
  showExchangeSummary(host, readSummary(screen))
}
