import { expect, it } from 'vitest'
import { heroExchangeState, mountExchange } from './hero-exchange-fixtures.mjs'

it('releases closed inventories and preserves the campaign result until the map is ready', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, panel, select, slot } = mountExchange(
    state,
    'en',
  )
  slot(0, 0).click()
  click('[data-exchange-actions]')
  const originalSlot = slot(0, 0)
  const originalInventory = select('.exchange-inventories')
  expect(panel.querySelector('.exchange-actions-menu')).not.toBeNull()

  const heldMap = { mode: 'map', campaignPending: true }
  expect(exchange.hold(heldMap)).toBe(true)
  expect(panel.contains(originalInventory)).toBe(true)
  expect(originalSlot.disabled).toBe(true)
  expect(exchange.paint(document.createElement('canvas'))).toBe(true)

  exchange.update({ mode: 'map' })
  expect(panel.hidden).toBe(true)
  expect(originalInventory.isConnected).toBe(false)
  expect(select('.exchange-inventories')).toBeNull()
  expect(select('.exchange-actions-menu')).toBeNull()
  expect(command).not.toHaveBeenCalled()

  const next = structuredClone(state)
  next.heroExchange.heroes[0].army.slots[0].count = 9
  exchange.update(next)
  expect(panel.hidden).toBe(false)
  expect(slot(0, 0)).not.toBe(originalSlot)
  expect(slot(0, 0).getAttribute('aria-label')).toContain('9')
  expect(select('.exchange-summary h3')).toBeNull()
  expect(command).not.toHaveBeenCalled()
})
