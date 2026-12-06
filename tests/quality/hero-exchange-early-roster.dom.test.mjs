import { expect, it } from 'vitest'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

it('waits for the native receiving slot before preselecting a recommended donation', () => {
  const state = heroExchangeState({ troopsOnly: true })
  state.heroExchange.heroes[0].army.slots.push({
    id: 8,
    name: 'Archer',
    count: 2,
  })
  const recipient = state.heroExchange.heroes[1]
  recipient.army.slots = [{ id: 9, name: 'Griffin', count: 5 }]
  const { click, command, exchange, select } = mountExchange(state, 'en')
  const advice = () => select('dialog.exchange-advice-dialog')

  click('[data-exchange-advice="0:0"]')
  expect(advice().textContent).toContain('Recommended: add to an empty slot')
  expect(advice().querySelector('[data-advice-select]')).toBeNull()
  click('[data-advice-close]')
  expect(command).not.toHaveBeenCalled()

  const ready = structuredClone(state)
  ready.heroExchange.heroes[1].army.slots.push(emptyStack())
  exchange.update(ready)
  click('[data-exchange-advice="0:0"]')
  click('[data-advice-select]')
  expect(advice()).toBeNull()
  expect(select('[data-exchange-confirm]').disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 6, pikemen(6).id)
})

it('retains the chosen transfer when the receiving hero name arrives', () => {
  const state = heroExchangeState()
  delete state.heroExchange.heroes[1].name
  const { click, command, exchange, select, slot } = mountExchange(state, 'en')
  const recipient = () =>
    select('.exchange-inventories > section:nth-child(2) h3')
  expect(recipient().textContent).toBe('')
  slot(0, 3).click()
  slot(1, 3).click()
  expect(select('[data-exchange-confirm]').disabled).toBe(false)

  const named = structuredClone(state)
  named.heroExchange.heroes[1].name = 'Orrin'
  exchange.update(named)
  expect(recipient().textContent).toBe('Orrin')
  expect(select('.exchange-route').textContent).toContain('Orrin')
  expect(select('[data-exchange-confirm]').disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(92, 0, 3, 3, 30, -1)
})
