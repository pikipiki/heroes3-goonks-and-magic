import { expect, it } from 'vitest'
import {
  emptyStack,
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

it('keeps an empty split amount invalid after the destination army updates', () => {
  const state = heroExchangeState()
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')
  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  click('[data-exchange-actions]')
  click('.exchange-actions-menu [data-exchange-split]')
  slot(1, 1).click()
  const quantity = select('[data-exchange-quantity]')
  expect(Number(quantity.value)).toBeGreaterThan(0)
  quantity.value = ''
  quantity.dispatchEvent(new Event('input', { bubbles: true }))
  expect(select('[data-exchange-confirm]').disabled).toBe(true)

  const updated = structuredClone(state)
  updated.heroExchange.heroes[1].army.slots[0].count += 1
  exchange.update(updated)
  expect(select('[data-exchange-quantity]').value).toBe('')
  expect(select('[data-exchange-confirm]').disabled).toBe(true)
  click('[data-exchange-confirm]')
  expect(command).not.toHaveBeenCalled()

  click('[data-exchange-qty-delta="1"]')
  expect(select('[data-exchange-quantity]').value).toBe('1')
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 1, 1)
  expect(select('[data-exchange-quantity]')).toBeNull()
  expect(select('[data-exchange-confirm]').disabled).toBe(true)
})

it('allows a donation when an allied army makes room without swapping its units', () => {
  const state = heroExchangeState()
  state.heroExchange.heroes[0].army.slots[1] = {
    id: 8,
    name: 'Archer',
    count: 2,
  }
  const ally = state.heroExchange.heroes[1]
  ally.owned = false
  ally.army.slots = Array.from({ length: 7 }, (unused, index) => ({
    id: index + 2,
    name: `Allied unit ${index + 1}`,
    count: 3,
  }))
  const { click, command, exchange, select, slot } = mountExchange(state, 'fr')
  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  expect(slot(1, 0).disabled).toBe(true)
  expect(select('.exchange-summary').textContent).toContain(
    'Aucun emplacement compatible chez l’autre héros.',
  )
  expect(command).not.toHaveBeenCalled()

  const vacancy = structuredClone(state)
  vacancy.heroExchange.heroes[1].army.slots[6] = emptyStack()
  exchange.update(vacancy)
  expect(slot(1, 0).disabled).toBe(true)
  expect(slot(1, 6).disabled).toBe(false)
  slot(1, 6).click()
  expect(select('.exchange-summary').textContent).toContain(
    'Les créatures vont rejoindre l’autre héros.',
  )
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 6, 6, 1)

  const accepted = structuredClone(vacancy)
  accepted.heroExchange.heroes[1].army.slots[6] =
    accepted.heroExchange.heroes[0].army.slots[0]
  accepted.heroExchange.heroes[0].army.slots[0] = emptyStack()
  exchange.update(accepted)
  expect(select('.exchange-summary').textContent).toContain(
    'Transfert terminé.',
  )
  expect(slot(0, 1).textContent).toContain('Archer')
  expect(command).toHaveBeenCalledOnce()
})
