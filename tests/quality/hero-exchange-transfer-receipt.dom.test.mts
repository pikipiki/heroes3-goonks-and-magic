import { required } from '../../src/browser/required-value.mts'
import { expect, it } from 'vitest'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mts'

it('keeps the French transfer pending until the received stack has the requested count', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state)

  const confirm = () => select<HTMLButtonElement>('[data-exchange-confirm]')

  required(slot(0, 0), 'transfer button').click()
  click('[data-exchange-actions]')
  click('[data-exchange-split]')
  required(slot(1, 0), 'transfer button').click()
  click('[data-exchange-qty-delta="1"]')

  const frenchConfirm = confirm()

  if (frenchConfirm === null) {
    throw new Error('Missing frenchConfirm')
  }

  expect(frenchConfirm.textContent).toBe('Confirmer')

  required(confirm(), 'transfer button').click()

  if (state.heroExchange.heroes[0].army.slots[0] === undefined) {
    throw new Error('Missing state.heroExchange.heroes[0].army.slots[0]')
  }

  expect(command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    2,
    state.heroExchange.heroes[0].army.slots[0].id,
  )

  const pendingLabel = confirm()

  if (pendingLabel === null) {
    throw new Error('Missing pendingLabel')
  }

  expect(pendingLabel.textContent).toBe('Transfert en cours…')

  const pendingButton = confirm()

  if (!(pendingButton instanceof HTMLButtonElement)) {
    throw new Error('Missing pendingButton')
  }

  expect(pendingButton.disabled).toBe(true)

  const progress = structuredClone(state)

  if (progress.heroExchange.heroes[1].army.slots[0] === undefined) {
    throw new Error('Missing progress.heroExchange.heroes[1].army.slots[0]')
  }

  progress.heroExchange.heroes[1].army.slots[0].count = 3
  exchange.update(progress)

  const progressLabel = confirm()

  if (progressLabel === null) {
    throw new Error('Missing progressLabel')
  }

  expect(progressLabel.textContent).toBe('Transfert en cours…')

  const progressButton = confirm()

  if (!(progressButton instanceof HTMLButtonElement)) {
    throw new Error('Missing progressButton')
  }

  expect(progressButton.disabled).toBe(true)

  const receipt = structuredClone(progress)

  if (receipt.heroExchange.heroes[0].army.slots[0] === undefined) {
    throw new Error('Missing receipt.heroExchange.heroes[0].army.slots[0]')
  }

  receipt.heroExchange.heroes[0].army.slots[0].count = 4

  if (receipt.heroExchange.heroes[1].army.slots[0] === undefined) {
    throw new Error('Missing receipt.heroExchange.heroes[1].army.slots[0]')
  }

  receipt.heroExchange.heroes[1].army.slots[0].count = 4
  exchange.update(receipt)

  const completedSummary = select('.exchange-summary')

  if (completedSummary === null) {
    throw new Error('Missing completedSummary')
  }

  expect(completedSummary.textContent).toContain('Transfert terminé.')

  const completedClose = select('[data-exchange-close]')

  if (!(completedClose instanceof HTMLButtonElement)) {
    throw new Error('Missing completedClose')
  }

  expect(completedClose.disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})

it('waits for the destination receipt after the engine updates the waiting army first', () => {
  const state = heroExchangeState({ joining: true, troopsOnly: true })
  const [waiting, recipient] = state.heroExchange.heroes

  waiting.army.needsLastStack = false
  waiting.army.slots[1] = { id: 8, name: 'Archer', count: 2 }

  const { click, command, exchange, panel, select, slot } = mountExchange(
    state,
    'en',
  )

  required(slot(0, 0), 'transfer button').click()
  required(slot(1, 0), 'transfer button').click()
  click('[data-exchange-confirm]')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 6, pikemen(6).id)

  waiting.army.slots[0] = emptyStack()
  exchange.update(state)

  const finish = () =>
    select<HTMLButtonElement>('[data-exchange-commit-joined]')

  const waitingFinish = finish()

  if (!(waitingFinish instanceof HTMLButtonElement)) {
    throw new Error('Missing waitingFinish')
  }

  expect(waitingFinish.disabled).toBe(true)

  required(finish(), 'transfer button').click()

  const queuedFinish = required(finish(), 'transfer button').cloneNode(false)

  if (!(queuedFinish instanceof HTMLButtonElement)) {
    throw new Error('Missing queuedFinish')
  }

  if (panel === null) {
    throw new Error('Missing panel')
  }

  queuedFinish.disabled = false
  panel.append(queuedFinish)
  queuedFinish.click()
  queuedFinish.remove()

  expect(command).toHaveBeenCalledTimes(1)

  recipient.army.slots[0] = pikemen(8)
  exchange.update(state)

  const readyFinish = finish()

  if (!(readyFinish instanceof HTMLButtonElement)) {
    throw new Error('Missing readyFinish')
  }

  expect(readyFinish.disabled).toBe(false)

  required(finish(), 'transfer button').click()

  expect(command.mock.calls).toEqual([[94, 0, 0, 0, 6, pikemen(6).id], [1]])
})

it('keeps the French actions disabled while the receiving slot is rearranged', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const recipient = state.heroExchange.heroes[1]
  const { click, command, exchange, select, slot } = mountExchange(state)

  required(slot(0, 0), 'transfer button').click()
  required(slot(1, 0), 'transfer button').click()
  click('[data-exchange-confirm]')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, pikemen(6).id)

  recipient.army.slots[0] = { id: 8, name: 'Archer', count: 2 }
  exchange.update(state)

  const actions = select('[data-exchange-actions]')

  if (!(actions instanceof HTMLButtonElement)) {
    throw new Error('Missing actions')
  }

  expect(actions.textContent).toBe('Transfert en cours…')
  expect(actions.disabled).toBe(true)

  actions.click()

  expect(command).toHaveBeenCalledTimes(1)

  recipient.army.slots[0] = pikemen(7)
  exchange.update(state)

  const transferredSummary = select('.exchange-summary')

  if (transferredSummary === null) {
    throw new Error('Missing transferredSummary')
  }

  expect(transferredSummary.textContent).toContain('Transfert terminé.')
  expect(select('[data-exchange-actions]')).toBeNull()

  const transferredClose = select('[data-exchange-close]')

  if (!(transferredClose instanceof HTMLButtonElement)) {
    throw new Error('Missing transferredClose')
  }

  expect(transferredClose.disabled).toBe(false)
})

it('blocks inspection while the receiving slot changes during an outstanding transfer', () => {
  const state = heroExchangeState({ joining: true, troopsOnly: true })
  const [waiting, recipient] = state.heroExchange.heroes

  waiting.army.needsLastStack = false

  const { click, command, exchange, select, slot } = mountExchange(state, 'en')

  required(slot(0, 0), 'transfer button').click()
  required(slot(1, 0), 'transfer button').click()
  click('[data-exchange-confirm]')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 6, pikemen(6).id)

  recipient.army.slots[0] = { id: 8, name: 'Archer', count: 2 }
  exchange.update(state)

  const details = () => select<HTMLButtonElement>('[data-exchange-details]')

  const pendingDetails = details()

  if (!(pendingDetails instanceof HTMLButtonElement)) {
    throw new Error('Missing pendingDetails')
  }

  expect(pendingDetails.disabled).toBe(true)

  required(details(), 'transfer button').click()

  expect(command).toHaveBeenCalledTimes(1)

  waiting.army.slots[0] = emptyStack()
  recipient.army.slots[0] = pikemen(8)
  exchange.update(state)

  expect(details()).toBeNull()

  const joiningSummary = select('.exchange-joining-done')

  if (joiningSummary === null) {
    throw new Error('Missing joiningSummary')
  }

  expect(joiningSummary.textContent).toContain('Piquiers will join')
})

it('requires a new destination when another hero takes over the receiving army', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')
  const confirm = '[data-exchange-confirm]'

  required(slot(0, 0), 'transfer button').click()
  required(slot(1, 0), 'transfer button').click()

  const selectedConfirm = select(confirm)

  if (!(selectedConfirm instanceof HTMLButtonElement)) {
    throw new Error('Missing selectedConfirm')
  }

  expect(selectedConfirm.disabled).toBe(false)

  const replacement = structuredClone(state)

  replacement.heroExchange.heroes[1].id = 32
  exchange.update(replacement)

  expect(select(confirm)).toBeNull()

  const firstSlot = slot(0, 0)

  if (!(firstSlot instanceof HTMLButtonElement)) {
    throw new Error('Missing firstSlot')
  }

  expect(firstSlot.ariaPressed).toBe('false')

  const secondSlot = slot(1, 0)

  if (!(secondSlot instanceof HTMLButtonElement)) {
    throw new Error('Missing secondSlot')
  }

  expect(secondSlot.ariaPressed).toBe('false')
  expect(command).not.toHaveBeenCalled()

  required(slot(0, 0), 'transfer button').click()
  required(slot(1, 0), 'transfer button').click()
  click(confirm)

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, pikemen(6).id)
})

it('does not confirm a queued transfer from a replacement army snapshot', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')

  required(slot(0, 0), 'transfer button').click()
  required(slot(1, 0), 'transfer button').click()
  click('[data-exchange-confirm]')

  const replacement = structuredClone(state)

  replacement.heroExchange.heroes[1].id = 32
  replacement.heroExchange.heroes[1].army.slots[0] = pikemen(7)
  exchange.update(replacement)

  const unchangedSummary = select('.exchange-summary')

  if (unchangedSummary === null) {
    throw new Error('Missing unchangedSummary')
  }

  expect(unchangedSummary.textContent).not.toContain('Transfer complete.')

  const replacementClose = select('[data-exchange-close]')

  if (!(replacementClose instanceof HTMLButtonElement)) {
    throw new Error('Missing replacementClose')
  }

  expect(replacementClose.disabled).toBe(false)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, pikemen(6).id)
})
