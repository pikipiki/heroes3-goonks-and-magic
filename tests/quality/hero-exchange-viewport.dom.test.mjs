import { expect, it } from 'vitest'
import {
  guardedGarrisonExchange,
  heroExchangeState,
  mountExchange,
} from './hero-exchange-fixtures.mjs'

it('preserves scroll positions, selected destination and focus during an army update', () => {
  const state = heroExchangeState()
  const { click, command, exchange, select, slot } = mountExchange(state, 'fr')
  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  slot(1, 1).click()
  expect(select('[data-exchange-confirm]').disabled).toBe(false)

  const scrollPositions = [
    ['.exchange-inventories', 14],
    ['.exchange-inventories > section:first-child', 31],
    ['.exchange-inventories > section:last-child', 47],
    ['.exchange-inventories > section:first-child .exchange-troop-grid', 63],
    ['.exchange-inventories > section:last-child .exchange-troop-grid', 79],
  ]
  for (const [selector, offset] of scrollPositions) {
    select(selector).scrollTop = offset
  }
  slot(1, 1).focus()

  const updated = structuredClone(state)
  updated.heroExchange.heroes[0].army.slots[0].count = 5
  exchange.update(updated)

  expect(document.activeElement).toBe(slot(1, 1))
  expect(select('.exchange-summary h3').textContent).toBe('Piquiers × 5')
  expect(select('.exchange-route').textContent).toContain('Orrin')
  expect(select('[data-exchange-confirm]').disabled).toBe(false)
  for (const [selector, offset] of scrollPositions) {
    expect(select(selector).scrollTop).toBe(offset)
  }
  expect(command).not.toHaveBeenCalled()
})

it('reorders a locked garrison internally without donating its creatures', () => {
  const { click, command, exchange, select, slot } = mountExchange(
    guardedGarrisonExchange(),
    'en',
  )
  slot(0, 0).click()
  slot(0, 1).click()
  expect(select('[data-exchange-confirm]').disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 2, 0, 1, 4, 1)

  const updated = guardedGarrisonExchange()
  updated.heroExchange.heroes[0].army.slots.reverse()
  exchange.update(updated)
  expect(slot(0, 1).textContent).toContain('Piquiers')
  expect(slot(1, 0).textContent).toContain('Archers')
  expect(command).toHaveBeenCalledOnce()
})
