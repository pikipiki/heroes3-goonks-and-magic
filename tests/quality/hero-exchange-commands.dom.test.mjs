import { expect, it, vi } from 'vitest'
import { pikeman } from './creature-presentation-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

it('shows occupied backpack slots by name and sends both artifact IDs for a swap', () => {
  const state = heroExchangeState()
  const [sender, receiver] = state.heroExchange.heroes
  sender.slots = [
    {
      slot: 19,
      id: 30,
      name: 'Dagger',
      icon: 11,
      backpack: true,
      destinations: [20],
    },
  ]
  receiver.slots = [
    {
      slot: 20,
      id: 31,
      name: 'Shield',
      icon: 12,
      backpack: true,
      destinations: [19],
    },
  ]
  const { click, command, select, slot } = mountExchange(state, 'en')

  const dagger = slot(0, 19)
  const shield = slot(1, 20)
  expect(dagger.querySelector('strong').textContent).toBe('Dagger')
  expect(dagger.querySelector('.ui-visually-hidden')).toBeNull()
  expect(shield.getAttribute('aria-label')).toBe('Orrin, Shield')
  dagger.click()
  slot(1, 20).click()
  expect(select('.exchange-summary').textContent).toContain(
    'Both items will swap heroes.',
  )
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(92, 0, 19, 20, 30, 31)
})

it('keeps the split quantity within the source army limit with a destination selected', () => {
  const { click, command, select, slot } = mountExchange(heroExchangeState())
  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  click('[data-exchange-actions]')
  click('.exchange-actions-menu [data-exchange-split]')
  slot(1, 1).click()

  const quantity = () => select('[data-exchange-quantity]')
  expect(quantity().value).toBe('1')
  expect(quantity().max).toBe('5')
  for (let increase = 0; increase < 4; increase++) {
    click('[data-exchange-qty-delta="1"]')
  }
  expect(quantity().value).toBe('5')
  expect(select('[data-exchange-qty-delta="1"]').disabled).toBe(true)
  click('[data-exchange-qty-delta="-1"]')
  expect(quantity().value).toBe('4')
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 4, 1)
})

it('waits for the requested destination count when a split joins an existing stack', () => {
  const state = heroExchangeState()
  const { click, command, exchange, select, slot } = mountExchange(state)
  const confirm = '[data-exchange-confirm]'
  click('[data-exchange-tab="troops"]')
  slot(0, 0).click()
  click('[data-exchange-actions]')
  click('.exchange-actions-menu [data-exchange-split]')
  slot(1, 0).click()
  click('[data-exchange-qty-delta="1"]')
  click(confirm)
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 2, 1)

  const partial = structuredClone(state)
  const [sender, receiver] = partial.heroExchange.heroes
  sender.army.slots[0].count = 5
  receiver.army.slots[0].count = 3
  exchange.update(partial)
  expect(select(confirm).disabled).toBe(true)
  expect(select('.exchange-summary').textContent).not.toContain(
    'Transfert terminé.',
  )
  click(confirm)
  expect(command).toHaveBeenCalledOnce()

  const acknowledged = structuredClone(partial)
  acknowledged.heroExchange.heroes[0].army.slots[0].count = 4
  acknowledged.heroExchange.heroes[1].army.slots[0].count = 4
  exchange.update(acknowledged)
  expect(select(confirm)).toBeNull()
  expect(select('.exchange-summary').textContent).toContain(
    'Transfert terminé.',
  )
})

it('lets the player prepare a split of a stack when another stack can stay with the hero', () => {
  const state = heroExchangeState({ troopsOnly: true })
  state.heroExchange.heroes[0].army.slots[1] = {
    id: 3,
    name: 'Archers',
    count: 4,
  }
  const { click, command, select, slot } = mountExchange(state)
  const quantity = () => select('[data-exchange-quantity]')
  slot(0, 0).click()
  click('[data-exchange-actions]')
  click('.exchange-actions-menu [data-exchange-split]')
  expect(quantity().max).toBe('6')
  click('[data-exchange-qty-delta="1"]')
  expect(quantity().value).toBe('2')
  expect(select('[data-exchange-confirm]').disabled).toBe(true)
  expect(command).not.toHaveBeenCalled()

  slot(1, 1).click()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 2, 1)
})

it('retains inspection but drops dismissal when the selected army stops belonging to the player', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, select, slot } = mountExchange(state)
  slot(0, 0).click()
  click('[data-exchange-actions]')
  const dismiss = '.exchange-actions-menu [data-exchange-dismiss]'
  const details = '.exchange-actions-menu [data-exchange-details]'
  expect(select(dismiss)).not.toBeNull()
  expect(select(details)).not.toBeNull()

  const readOnly = structuredClone(state)
  readOnly.heroExchange.heroes[0].owned = false
  exchange.update(readOnly)
  expect(slot(0, 0).getAttribute('aria-pressed')).toBe('true')
  click('[data-exchange-actions]')
  expect(select(dismiss)).toBeNull()
  expect(select('.exchange-actions-menu [data-exchange-split]')).toBeNull()
  click(details)
  expect(command).toHaveBeenCalledExactlyOnceWith(41, 21, 0)
})

it('keeps the only stack in the hero army when the player taps the completed recruitment card', () => {
  const state = heroExchangeState({ joining: true, troopsOnly: true })
  const [waiting, recipient] = state.heroExchange.heroes
  const lastStack = pikemen(1)
  waiting.army.slots = [emptyStack()]
  recipient.army.slots = [lastStack, emptyStack()]
  const { click, command, select, slot } = mountExchange(state, 'en')

  slot(1, 0).click()
  expect(slot(0, 0).classList.contains('exchange-joining-done')).toBe(true)
  slot(0, 0).click()
  expect(slot(1, 0).getAttribute('aria-pressed')).toBe('true')
  expect(select('[data-exchange-confirm]')).toBeNull()
  expect(command).not.toHaveBeenCalled()

  slot(1, 1).click()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 3, 0, 1, 1, lastStack.id)
})

it.each([
  { view: 'hero exchange', troopsOnly: false, closeCommand: 93 },
  { view: 'army arrangement', troopsOnly: true, closeCommand: 1 },
])(
  'recovers a $view close with no native receipt',
  ({ troopsOnly, closeCommand }) => {
    const state = heroExchangeState({ troopsOnly })
    const { click, command, exchange, panel, select } = mountExchange(state)
    const close = () => select('[data-exchange-close]')

    click('[data-exchange-close]')
    expect(command).toHaveBeenCalledExactlyOnceWith(closeCommand)
    expect(close().disabled).toBe(true)
    vi.advanceTimersByTime(3999)
    expect(close().disabled).toBe(true)
    vi.advanceTimersByTime(1)
    expect(close().disabled).toBe(false)

    click('[data-exchange-close]')
    expect(command.mock.calls).toEqual([[closeCommand], [closeCommand]])
    exchange.update({ mode: 'map' })
    vi.advanceTimersByTime(4000)
    expect(panel.isConnected).toBe(false)
    exchange.update(state)
    expect(close().disabled).toBe(false)
  },
)

it('rejects invalid quantities and transfers only a valid split', () => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  menu.click('[data-exchange-tab="troops"]')
  menu.slot(0, 0).click()
  menu.click('[data-exchange-actions]')
  menu.click('[data-exchange-split]')
  menu.slot(1, 0).click()
  const quantity = menu.select('[data-exchange-quantity]')
  expect(quantity.max).toBe('5')
  quantity.value = '6'
  quantity.dispatchEvent(new Event('input', { bubbles: true }))
  expect(menu.select('[data-exchange-confirm]').disabled).toBe(true)
  quantity.value = '3'
  quantity.dispatchEvent(new Event('input', { bubbles: true }))
  menu.click('[data-exchange-qty-delta="1"]')
  expect(menu.select('[data-exchange-quantity]').value).toBe('4')
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    4,
    pikeman.id,
  )
})
