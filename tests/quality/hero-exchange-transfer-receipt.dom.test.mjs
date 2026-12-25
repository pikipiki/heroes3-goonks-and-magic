import { expect, it } from 'vitest'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

it('keeps the French transfer pending until the received stack has the requested count', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state)

  const confirm = () => select('[data-exchange-confirm]')

  slot(0, 0).click()
  click('[data-exchange-actions]')
  click('[data-exchange-split]')
  slot(1, 0).click()
  click('[data-exchange-qty-delta="1"]')

  expect(confirm().textContent).toBe('Confirmer')

  confirm().click()

  expect(command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    2,
    state.heroExchange.heroes[0].army.slots[0].id,
  )
  expect(confirm().textContent).toBe('Transfert en cours…')
  expect(confirm().disabled).toBe(true)

  const progress = structuredClone(state)

  progress.heroExchange.heroes[1].army.slots[0].count = 3
  exchange.update(progress)

  expect(confirm().textContent).toBe('Transfert en cours…')
  expect(confirm().disabled).toBe(true)

  const receipt = structuredClone(progress)

  receipt.heroExchange.heroes[0].army.slots[0].count = 4
  receipt.heroExchange.heroes[1].army.slots[0].count = 4
  exchange.update(receipt)

  expect(select('.exchange-summary').textContent).toContain(
    'Transfert terminé.',
  )
  expect(select('[data-exchange-close]').disabled).toBe(false)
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

  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 6, pikemen(6).id)

  waiting.army.slots[0] = emptyStack()
  exchange.update(state)

  const finish = () => select('[data-exchange-commit-joined]')

  expect(finish().disabled).toBe(true)

  finish().click()

  const queuedFinish = finish().cloneNode(false)

  queuedFinish.disabled = false
  panel.append(queuedFinish)
  queuedFinish.click()
  queuedFinish.remove()

  expect(command).toHaveBeenCalledTimes(1)

  recipient.army.slots[0] = pikemen(8)
  exchange.update(state)

  expect(finish().disabled).toBe(false)

  finish().click()

  expect(command.mock.calls).toEqual([[94, 0, 0, 0, 6, pikemen(6).id], [1]])
})

it('keeps the French actions disabled while the receiving slot is rearranged', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const recipient = state.heroExchange.heroes[1]
  const { click, command, exchange, select, slot } = mountExchange(state)

  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, pikemen(6).id)

  recipient.army.slots[0] = { id: 8, name: 'Archer', count: 2 }
  exchange.update(state)

  const actions = select('[data-exchange-actions]')

  expect(actions.textContent).toBe('Transfert en cours…')
  expect(actions.disabled).toBe(true)

  actions.click()

  expect(command).toHaveBeenCalledTimes(1)

  recipient.army.slots[0] = pikemen(7)
  exchange.update(state)

  expect(select('.exchange-summary').textContent).toContain(
    'Transfert terminé.',
  )
  expect(select('[data-exchange-actions]')).toBeNull()
  expect(select('[data-exchange-close]').disabled).toBe(false)
})

it('blocks inspection while the receiving slot changes during an outstanding transfer', () => {
  const state = heroExchangeState({ joining: true, troopsOnly: true })
  const [waiting, recipient] = state.heroExchange.heroes

  waiting.army.needsLastStack = false

  const { click, command, exchange, select, slot } = mountExchange(state, 'en')

  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 6, pikemen(6).id)

  recipient.army.slots[0] = { id: 8, name: 'Archer', count: 2 }
  exchange.update(state)

  const details = () => select('[data-exchange-details]')

  expect(details().disabled).toBe(true)

  details().click()

  expect(command).toHaveBeenCalledTimes(1)

  waiting.army.slots[0] = emptyStack()
  recipient.army.slots[0] = pikemen(8)
  exchange.update(state)

  expect(details()).toBeNull()
  expect(select('.exchange-joining-done').textContent).toContain(
    'Piquiers will join',
  )
})

it('requires a new destination when another hero takes over the receiving army', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')
  const confirm = '[data-exchange-confirm]'

  slot(0, 0).click()
  slot(1, 0).click()

  expect(select(confirm).disabled).toBe(false)

  const replacement = structuredClone(state)

  replacement.heroExchange.heroes[1].id = 32
  exchange.update(replacement)

  expect(select(confirm)).toBeNull()
  expect(slot(0, 0).ariaPressed).toBe('false')
  expect(slot(1, 0).ariaPressed).toBe('false')
  expect(command).not.toHaveBeenCalled()

  slot(0, 0).click()
  slot(1, 0).click()
  click(confirm)

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, pikemen(6).id)
})

it('does not confirm a queued transfer from a replacement army snapshot', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')

  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')

  const replacement = structuredClone(state)

  replacement.heroExchange.heroes[1].id = 32
  replacement.heroExchange.heroes[1].army.slots[0] = pikemen(7)
  exchange.update(replacement)

  expect(select('.exchange-summary').textContent).not.toContain(
    'Transfer complete.',
  )
  expect(select('[data-exchange-close]').disabled).toBe(false)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, pikemen(6).id)
})
