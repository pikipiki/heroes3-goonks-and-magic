import {
  canSplit,
  hasWaitingTroops,
  showsTroops,
  splitLimit,
} from './exchange-data.mjs'
import { sideMarkup, translate } from './exchange-slot-markup.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

import type { ExchangeToolbarProps } from '../components/exchange/ExchangeToolbar/ExchangeToolbar.types.js'
import type { DrawnExchange } from './exchange-slot-markup.mjs'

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

function tabsMarkup(screen: DrawnExchange, locked: string) {
  if (screen.session.troopsOnly) return ''

  const troops = showsTroops(screen.session)

  const attributes = (tab: string) =>
    `data-exchange-tab="${tab}" data-exchange-focus="${tab}" ${locked}`

  return verticalTabsMarkup({
    className: 'exchange-tabs',
    label: translate(screen, 'Type d’échange', 'Exchange type'),
    horizontal: true,
    items: [
      {
        label: translate(screen, 'Équipement', 'Equipment'),
        selected: !troops,
        attributes: attributes('equipment'),
      },
      {
        label: translate(screen, 'Troupes', 'Army'),
        selected: troops,
        attributes: attributes('troops'),
      },
    ],
  })
}

function quantityMarkup(screen: DrawnExchange) {
  const { choice, session } = screen
  const { quantity, splitMode } = session
  if (!splitMode || !canSplit(session, choice)) return ''

  const most = choice.target ? choice.limit : splitLimit(session)

  return `<label class="exchange-quantity"><span>${translate(screen, 'Quantité à scinder', 'Split quantity')}</span><span class="exchange-stepper">
     <button type="button" data-exchange-qty-delta="-1" aria-label="${translate(screen, 'Diminuer la quantité', 'Decrease quantity')}" ${quantity <= 1 ? 'disabled' : ''}>−</button>
     <input type="number" inputmode="numeric" enterkeyhint="done" min="1" max="${most}" value="${quantity || ''}" aria-label="${translate(screen, 'Quantité', 'Quantity')}" data-exchange-quantity>
     <button type="button" data-exchange-qty-delta="1" aria-label="${translate(screen, 'Augmenter la quantité', 'Increase quantity')}" ${quantity >= most ? 'disabled' : ''}>+</button>
    </span></label>`
}

function confirmText(screen: DrawnExchange) {
  const { choice, session } = screen
  if (session.pending)
    return translate(screen, 'Transfert en cours…', 'Transferring…')

  if (session.splitMode) return translate(screen, 'Confirmer', 'Confirm')

  return choice.swap
    ? translate(screen, 'Confirmer l’échange', 'Confirm exchange')
    : translate(screen, 'Confirmer le transfert', 'Confirm transfer')
}

function mainActionMarkup(screen: DrawnExchange, locked: string) {
  const { choice, session } = screen
  const { heroes, joining, pending, quantity, source, splitMode } = session

  const primary = (name: string, state: string, label: string) =>
    `<button type="button" class="primary" data-exchange-${name} data-exchange-focus="${name}" ${state}>${label}</button>`

  if (splitMode || choice.target) {
    const available = session.turn && heroes.some(({ owned }) => owned)
    const refused =
      !choice.target ||
      !available ||
      !!pending ||
      quantity < 1 ||
      quantity > choice.limit

    return primary('confirm', refused ? 'disabled' : '', confirmText(screen))
  }

  if (joining && source?.side === 0)
    return primary('details', locked, translate(screen, 'Fiche', 'Details'))

  if (showsTroops(session)) {
    const label = pending
      ? translate(screen, 'Transfert en cours…', 'Transferring…')
      : 'Actions'

    return primary('actions', locked, label)
  }

  const label = translate(screen, 'Confirmer le transfert', 'Confirm transfer')

  return `<button type="button" class="primary" data-exchange-confirm data-exchange-focus="confirm" disabled>${label}</button>`
}

function actionsMarkup(screen: DrawnExchange, locked: string) {
  const { choice, session } = screen
  if (session.confirmFinish)
    return `<div class="exchange-actions"><button data-exchange-cancel-finish>${translate(screen, 'Retour', 'Back')}</button><button class="primary" data-exchange-commit-finish>${translate(screen, 'Confirmer et terminer', 'Confirm and finish')}</button></div>`

  if (choice.item) {
    const reset = session.splitMode
      ? translate(screen, 'Sans scinder', 'No split')
      : translate(screen, 'Désélection', 'Deselect')

    return `
    ${quantityMarkup(screen)}
    <div class="exchange-actions">
     <button type="button" data-exchange-reset data-exchange-focus="reset" ${locked}>${reset}</button>
     ${mainActionMarkup(screen, locked)}
    </div>`
  }

  if (!hasWaitingTroops(session)) return ''

  return session.joinExchanged || session.pending?.transferredBetweenArmies
    ? `<div class="exchange-actions"><button type="button" class="primary" data-exchange-commit-joined data-exchange-focus="commit-joined" ${locked}>${translate(screen, 'Confirmer l’échange', 'Confirm exchange')}</button></div>`
    : `<div class="exchange-actions"><button type="button" data-exchange-skip data-exchange-focus="skip" ${locked}>${translate(screen, 'Ne rien transférer', 'Transfer nothing')}</button></div>`
}

export function exchangeMarkup(screen: DrawnExchange): string {
  const { choice, session } = screen
  const locked = session.pending ? 'disabled' : ''
  const help =
    session.joining && !choice.target
      ? `<p class="exchange-joining-help">${translate(screen, 'Déplace, fusionne ou échange les troupes. Seules les créatures placées dans l’armée du héros le rejoindront.', 'Move, merge or swap units. Only creatures placed in the hero’s army will join them.')}</p>`
      : ''
  const sides = session.heroes.map((hero, side) =>
    sideMarkup(screen, hero, side),
  )

  return `<header class="exchange-toolbar"></header>
  ${tabsMarkup(screen, locked)}
  ${help}
  <div class="exchange-inventories">${sides.join('')}</div>
  <footer class="exchange-detail">
   ${actionsMarkup(screen, locked)}
  </footer>`
}
