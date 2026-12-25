import {
  canSplit,
  hasWaitingTroops,
  heroAt,
  isTroop,
  showsTroops,
  splitLimit,
} from './exchange-data.mjs'
import { instructionText } from './exchange-instruction.mjs'
import { sideMarkup, slotName, translate } from './exchange-slot-markup.mjs'
import type { DrawnExchange } from './exchange-slot-markup.mjs'
import { plainGameText } from './game-text.mjs'
import { escapeUI } from './ui/material-components.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

function titleText(screen: DrawnExchange) {
  const { garrison, joining, troopsOnly } = screen.session
  if (joining) return translate(screen, 'Faire de la place', 'Make room')

  if (!troopsOnly)
    return translate(screen, 'Échange entre héros', 'Hero exchange')

  return garrison
    ? translate(screen, 'Laisser des gardes', 'Leave guards')
    : translate(screen, 'Répartir les troupes', 'Arrange army')
}

function closeMarkup(screen: DrawnExchange, locked: string) {
  const { confirmFinish, troopsOnly } = screen.session
  if (confirmFinish) return ''

  const label = troopsOnly
    ? translate(screen, 'Terminer la répartition', 'Finish arranging army')
    : translate(screen, 'Fermer l’échange', 'Close exchange')

  return `<button type="button" data-exchange-close data-exchange-focus="close" aria-label="${label}" ${locked}>×</button>`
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

function routeMarkup(screen: DrawnExchange) {
  const { choice, session } = screen
  const { swap, target } = choice
  const { destination, source } = session
  if (!target || !source || !destination) return ''

  const place =
    target.name || !showsTroops(session)
      ? ` · ${escapeUI(target.name || slotName(screen, target))}`
      : ''

  return `<p class="exchange-route"><span>${escapeUI(heroAt(session, source.side).name)}</span> <span aria-hidden="true">${swap ? '⇄' : '→'}</span>
      <span>${escapeUI(heroAt(session, destination.side).name)}</span>${place}</p>`
}

function statusText(screen: DrawnExchange) {
  const { session } = screen
  if (!session.confirmFinish) return session.message || instructionText(screen)

  const introduction = translate(
    screen,
    'Terminer sans ces troupes : ',
    'Finish without these units: ',
  )
  const waiting = heroAt(session, 0)
    .roster.filter(isTroop)
    .map(({ count, name }) => `${name} × ${count}`)

  return escapeUI(introduction + waiting.join(', '))
}

function summaryMarkup(screen: DrawnExchange) {
  const { item, target } = screen.choice
  const count = showsTroops(screen.session) ? ` × ${item?.count}` : ''
  const title = item ? `<h3>${escapeUI(item.name)}${count}</h3>` : ''
  const description =
    !target && item?.description
      ? `<p class="exchange-description">${escapeUI(plainGameText(item.description))}</p>`
      : ''

  return `<div class="exchange-summary" aria-live="polite" aria-atomic="true">
    ${title}
    ${routeMarkup(screen)}
    <p>${statusText(screen)}</p>
    ${description}
   </div>`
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

  return `<header class="exchange-toolbar">
   <h2>${titleText(screen)}</h2>
   ${closeMarkup(screen, locked)}
  </header>
  ${tabsMarkup(screen, locked)}
  ${help}
  <div class="exchange-inventories">${sides.join('')}</div>
  <footer class="exchange-detail">
   ${summaryMarkup(screen)}
   ${actionsMarkup(screen, locked)}
  </footer>`
}
