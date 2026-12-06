import { expect, it } from 'vitest'
import {
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

const confirm = '[data-exchange-confirm]'

function prepareTransfer() {
  const state = heroExchangeState({ troopsOnly: true })
  const view = mountExchange(state, 'en')
  view.slot(0, 0).click()
  view.slot(1, 0).click()
  return { state, ...view }
}

it('prevents a second troop order during a synchronous native callback', () => {
  const { click, command, select } = prepareTransfer()
  command.mockImplementationOnce(() => {
    select(confirm).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  click(confirm)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
  expect(select(confirm).disabled).toBe(true)
})

it('preserves the receipt when the engine confirms a transfer synchronously', () => {
  const { click, command, exchange, select, state } = prepareTransfer()
  const receipt = structuredClone(state)
  receipt.heroExchange.heroes[0].army.slots[0] = pikemen(1)
  receipt.heroExchange.heroes[1].army.slots[0] = pikemen(7)
  command.mockImplementationOnce(() => exchange.update(receipt))
  click(confirm)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
  expect(select('.exchange-summary').textContent).toContain(
    'Transfer complete.',
  )
  expect(select('[data-exchange-close]').disabled).toBe(false)
})

it('keeps the original order pending if the turn ends before its receipt', () => {
  const { click, command, exchange, select, state } = prepareTransfer()
  click(confirm)
  expect(select(confirm).disabled).toBe(true)

  exchange.update({ ...state, turn: false })
  const actions = select('[data-exchange-actions]')
  expect(actions.textContent).toBe('Transferring…')
  expect(actions.disabled).toBe(true)
  expect(select('[data-exchange-close]').disabled).toBe(true)

  const receipt = structuredClone(state)
  receipt.heroExchange.heroes[0].army.slots[0] = pikemen(1)
  receipt.heroExchange.heroes[1].army.slots[0] = pikemen(7)
  exchange.update({ ...receipt, turn: false })
  expect(select('.exchange-summary').textContent).toContain(
    'Transfer complete.',
  )
  expect(select('[data-exchange-close]').disabled).toBe(false)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)
})
