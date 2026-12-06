import { expect, it } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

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
