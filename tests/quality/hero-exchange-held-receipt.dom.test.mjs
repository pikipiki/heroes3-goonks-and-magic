import { expect, it, vi } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

it('keeps the original exchange locked while a campaign receipt is still pending', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, panel, select } = mountExchange(state, 'en')
  click('[data-exchange-close]')
  expect(command).toHaveBeenCalledExactlyOnceWith(1)

  const heldMap = { mode: 'map', campaignPending: true }
  expect(exchange.hold(heldMap)).toBe(true)
  const previous = select('[data-exchange-close]')
  expect(previous.disabled).toBe(true)
  vi.advanceTimersByTime(4_001)

  expect(panel.isConnected).toBe(true)
  const controls = [...panel.querySelectorAll('button,input')]
  expect(controls.length).toBeGreaterThan(0)
  expect(controls.every((control) => control.disabled)).toBe(true)
  click('[data-exchange-close]')
  expect(command).toHaveBeenCalledTimes(1)

  exchange.update(state)
  expect(select('[data-exchange-close]').disabled).toBe(false)
  click('[data-exchange-close]')
  expect(command.mock.calls).toEqual([[1], [1]])
})

it('keeps the in-flight troop transfer locked until the campaign map returns', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, panel, select, slot } = mountExchange(
    state,
    'en',
  )
  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 5, 1)

  const heldMap = { mode: 'map', campaignPending: true }
  expect(exchange.hold(heldMap)).toBe(true)
  const inventory = select('.exchange-inventories')
  vi.advanceTimersByTime(8_001)
  expect(select('.exchange-inventories')).toBe(inventory)
  expect(select('[data-exchange-confirm]').disabled).toBe(true)
  expect(select('[data-exchange-close]').disabled).toBe(true)
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledTimes(1)

  exchange.update({ mode: 'map' })
  expect(panel.isConnected).toBe(false)
  expect(inventory.isConnected).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})
