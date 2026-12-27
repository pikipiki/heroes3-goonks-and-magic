import {
  canSplit,
  hasWaitingTroops,
  showsTroops,
  splitLimit,
} from './exchange-data.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { createButtonSource } from './ui/render.mjs'

import type { MessageKey } from '../i18n/messages.js'
import type { DrawnExchange } from './exchange-slot-markup.mjs'

function controlLabel(screen: DrawnExchange, messageKey: MessageKey): string {
  return readMessage(messageKey, screen.french ? 'fr' : 'en')
}

function exchangeButton(
  screen: DrawnExchange,
  action: string,
  label: MessageKey,
  disabled: boolean,
  primary = false,
): HTMLButtonElement {
  const button = createButtonSource(disabled)
  button.type = 'button'
  button.setAttribute(`data-exchange-${action}`, '')
  button.dataset['exchangeFocus'] = action
  button.textContent = controlLabel(screen, label)
  if (primary) {
    button.className = 'primary'
  }

  return button
}

function stepButton(
  symbol: string,
  label: string,
  change: number,
  disabled: boolean,
): HTMLButtonElement {
  const button = createButtonSource(disabled)
  button.type = 'button'
  button.dataset['exchangeQtyDelta'] = String(change)
  button.setAttribute('aria-label', label)
  button.textContent = symbol

  return button
}

function quantityControl(screen: DrawnExchange): HTMLLabelElement | null {
  const { choice, session } = screen
  const { quantity, splitMode } = session
  if (!splitMode || !canSplit(session, choice)) {
    return null
  }

  const maximum = choice.target ? choice.limit : splitLimit(session)
  const label = document.createElement('label')
  label.className = 'exchange-quantity'
  const caption = document.createElement('span')
  caption.textContent = controlLabel(screen, 'exchange.splitQuantity')
  const stepper = document.createElement('span')
  stepper.className = 'exchange-stepper'
  const input = document.createElement('input')
  input.type = 'number'
  input.inputMode = 'numeric'
  input.enterKeyHint = 'done'
  input.min = '1'
  input.max = String(maximum)
  input.defaultValue = quantity ? String(quantity) : ''
  input.setAttribute('aria-label', controlLabel(screen, 'exchange.quantity'))
  input.setAttribute('data-exchange-quantity', '')
  const less = controlLabel(screen, 'exchange.decreaseQuantity')
  const more = controlLabel(screen, 'exchange.increaseQuantity')
  const decrement = stepButton('−', less, -1, quantity <= 1)
  const increment = stepButton('+', more, 1, quantity >= maximum)
  stepper.append(decrement, input, increment)
  label.append(caption, stepper)

  return label
}

function confirmLabel(screen: DrawnExchange): MessageKey {
  const { choice, session } = screen
  if (session.pending) {
    return 'exchange.transferring'
  }

  if (session.splitMode) {
    return 'exchange.confirm'
  }

  return choice.swap ? 'exchange.confirmExchange' : 'exchange.confirmTransfer'
}

function transferAvailable(screen: DrawnExchange): boolean {
  const { choice, session } = screen
  const owned = session.heroes.some(({ owned }) => owned)
  const available = Boolean(session.turn) && owned
  const inRange = session.quantity >= 1 && session.quantity <= choice.limit
  const hasTarget = Boolean(choice.target) && !session.pending

  return hasTarget && available && inRange
}

function mainButton(screen: DrawnExchange): HTMLButtonElement {
  const { choice, session } = screen
  const locked = Boolean(session.pending)
  if (session.splitMode || choice.target) {
    const label = confirmLabel(screen)
    const disabled = !transferAvailable(screen)

    return exchangeButton(screen, 'confirm', label, disabled, true)
  }

  if (session.joining && session.source?.side === 0) {
    return exchangeButton(screen, 'details', 'exchange.details', locked, true)
  }

  if (showsTroops(session)) {
    const label = locked ? 'exchange.transferring' : 'exchange.actions'

    return exchangeButton(screen, 'actions', label, locked, true)
  }

  return exchangeButton(
    screen,
    'confirm',
    'exchange.confirmTransfer',
    true,
    true,
  )
}

function finishButton(
  screen: DrawnExchange,
  action: string,
  label: MessageKey,
  primary: boolean,
): HTMLButtonElement {
  const button = exchangeButton(screen, action, label, false, primary)
  button.removeAttribute('type')
  delete button.dataset['exchangeFocus']

  return button
}

function actionRow(...buttons: HTMLButtonElement[]): HTMLDivElement {
  const actions = document.createElement('div')
  actions.className = 'exchange-actions'
  actions.append(...buttons)

  return actions
}

export function exchangeControlNodes(screen: DrawnExchange): HTMLElement[] {
  const { choice, session } = screen
  const locked = Boolean(session.pending)
  if (session.confirmFinish) {
    const cancel = finishButton(
      screen,
      'cancel-finish',
      'exchange.cancelFinish',
      false,
    )
    const finish = finishButton(
      screen,
      'commit-finish',
      'exchange.commitFinish',
      true,
    )

    return [actionRow(cancel, finish)]
  }

  if (choice.item) {
    const label = session.splitMode ? 'exchange.noSplit' : 'exchange.deselect'
    const reset = exchangeButton(screen, 'reset', label, locked)
    const actions = actionRow(reset, mainButton(screen))
    const quantity = quantityControl(screen)

    return quantity ? [quantity, actions] : [actions]
  }

  if (!hasWaitingTroops(session)) {
    return []
  }

  const exchanged =
    session.joinExchanged || session.pending?.transferredBetweenArmies
  const button = exchanged
    ? exchangeButton(
        screen,
        'commit-joined',
        'exchange.confirmExchange',
        locked,
        true,
      )
    : exchangeButton(screen, 'skip', 'exchange.transferNothing', locked)

  return [actionRow(button)]
}
