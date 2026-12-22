import { expect, it, vi } from 'vitest'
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
  expect(panel.isConnected).toBe(false)
  expect(originalInventory.isConnected).toBe(false)
  expect(select('.exchange-inventories')).toBeNull()
  expect(select('.exchange-actions-menu')).toBeNull()
  expect(command).not.toHaveBeenCalled()

  const next = structuredClone(state)
  next.heroExchange.heroes[0].army.slots[0].count = 9
  exchange.update(next)
  expect(panel.isConnected).toBe(true)
  expect(slot(0, 0)).not.toBe(originalSlot)
  expect(slot(0, 0).getAttribute('aria-label')).toContain('9')
  expect(select('.exchange-summary h3')).toBeNull()
  expect(command).not.toHaveBeenCalled()
})

it('releases the mobile tray when the native exchange takes over', () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { click, command, exchange, panel, select } = mountExchange(state, 'en')
  const inventory = select('.exchange-inventories')
  inventory.scrollTop = 34

  click('[data-exchange-close]')
  expect(command).toHaveBeenCalledExactlyOnceWith(1)
  exchange.update(heroExchangeState({ troopsOnly: true, classicOnly: true }))
  expect(panel.isConnected).toBe(false)
  expect(inventory.isConnected).toBe(false)
  expect(exchange.hold({ mode: 'map', campaignPending: true })).toBe(false)

  vi.advanceTimersByTime(4000)
  expect(panel.childElementCount).toBe(0)
  exchange.update(state)
  exchange.showMobile()
  expect(panel.isConnected).toBe(true)
  expect(select('.exchange-inventories')).not.toBe(inventory)
  expect(select('.exchange-inventories').scrollTop).toBe(34)
  expect(select('[data-exchange-close]').disabled).toBe(false)

  exchange.update({ mode: 'map' })
  exchange.showMobile()
  expect(panel.isConnected).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})

it('keeps answering while the shared dialog hosts the exchange panel', () => {
  const state = heroExchangeState()
  const { click, exchange, panel, slot } = mountExchange(state, 'en')
  const dialogPaper = document.createElement('section')
  document.body.append(dialogPaper)
  dialogPaper.append(panel)

  click('[data-exchange-tab="troops"]')
  expect(slot(0, 0).getAttribute('aria-label')).toContain('Piquiers')
  exchange.update(state)
  expect(panel.parentElement).toBe(dialogPaper)
  exchange.update({ mode: 'map' })
  expect(panel.isConnected).toBe(false)
})
