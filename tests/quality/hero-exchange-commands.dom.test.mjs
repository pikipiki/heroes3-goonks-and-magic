import { expect, it, vi } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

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
    expect(panel.hidden).toBe(true)
    exchange.update(state)
    expect(close().disabled).toBe(false)
  },
)
