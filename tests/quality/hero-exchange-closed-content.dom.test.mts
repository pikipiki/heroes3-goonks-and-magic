import { expect, it } from 'vitest'
import { heroExchangeState } from './hero-exchange-fixtures.mts'
import { playExchange } from './hero-exchange-player-fixtures.mts'
import { passTime } from './simulated-time-fixture.mts'

it('releases closed inventories and preserves the campaign result until the map is ready', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const {
    action,
    inventory,
    slot,
    press,
    pick,
    selection,
    command,
    exchange,
    panel,
  } = playExchange(state, 'en')

  if (panel === null) {
    throw new Error('Missing exchange panel')
  }

  await pick(0, 0)

  const originalSlot = slot(0, 0)
  const originalInventory = inventory(0)

  if (originalInventory === undefined) {
    throw new Error('Missing inventory')
  }

  if (!(originalSlot instanceof HTMLButtonElement)) {
    throw new Error('Missing original button')
  }

  await press('actions')

  expect(action('details')).not.toBeNull()

  const heldMap = { mode: 'map', campaignPending: true }

  expect(exchange.hold(heldMap)).toBe(true)
  expect(panel.contains(originalInventory)).toBe(true)
  expect(originalSlot.disabled).toBe(true)
  expect(exchange.paint(document.createElement('canvas'))).toBe(true)

  exchange.update({ mode: 'map' })

  expect(panel.isConnected).toBe(false)
  expect(originalInventory.isConnected).toBe(false)
  expect(panel.childElementCount).toBe(0)
  expect(command).not.toHaveBeenCalled()

  const next = structuredClone(state)

  if (next.heroExchange.heroes[0].army.slots[0] === undefined) {
    throw new Error('Missing first troop')
  }

  next.heroExchange.heroes[0].army.slots[0].count = 9
  exchange.update(next)

  expect(panel.isConnected).toBe(true)
  expect(slot(0, 0)).not.toBe(originalSlot)

  const updatedSlot = slot(0, 0)

  if (updatedSlot === undefined) {
    throw new Error('Missing updatedSlot')
  }

  expect(updatedSlot.getAttribute('aria-label')).toContain('9')
  expect(selection()).toBeNull()
  expect(command).not.toHaveBeenCalled()
})

it('releases the mobile tray when the native exchange takes over', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const { button, press, command, exchange, panel, select } = playExchange(
    state,
    'en',
  )
  const inventory = select('.exchange-inventories')

  if (panel === null) {
    throw new Error('Missing exchange panel')
  }

  if (inventory === null) {
    throw new Error('Missing exchange inventories')
  }

  inventory.scrollTop = 34

  await press('close')

  expect(command).toHaveBeenCalledExactlyOnceWith(1)

  exchange.update(heroExchangeState({ troopsOnly: true, classicOnly: true }))

  expect(panel.isConnected).toBe(false)
  expect(inventory.isConnected).toBe(false)
  expect(exchange.hold({ mode: 'map', campaignPending: true })).toBe(false)

  await passTime(4000)

  expect(panel.childElementCount).toBe(0)

  exchange.update(state)
  exchange.showMobile()

  expect(panel.isConnected).toBe(true)
  expect(select('.exchange-inventories')).not.toBe(inventory)

  const reopenedInventory = select('.exchange-inventories')

  if (reopenedInventory === null) {
    throw new Error('Missing reopenedInventory')
  }

  expect(reopenedInventory.scrollTop).toBe(34)

  const closeButton = button('close')

  if (!(closeButton instanceof HTMLButtonElement)) {
    throw new Error('Missing closeButton')
  }

  expect(closeButton.disabled).toBe(false)

  exchange.update({ mode: 'map' })
  exchange.showMobile()

  expect(panel.isConnected).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})

it('keeps answering while the shared dialog hosts the exchange panel', async () => {
  const state = heroExchangeState()
  const { slot, openTab, exchange, panel } = playExchange(state, 'en')
  const dialogPaper = document.createElement('section')

  if (panel === null) {
    throw new Error('Missing exchange panel')
  }

  document.body.append(dialogPaper)
  dialogPaper.append(panel)

  await openTab('troops')

  const dialogSlot = slot(0, 0)

  if (dialogSlot === undefined) {
    throw new Error('Missing dialogSlot')
  }

  expect(dialogSlot.getAttribute('aria-label')).toContain('Piquiers')

  exchange.update(state)

  expect(panel.parentElement).toBe(dialogPaper)

  exchange.update({ mode: 'map' })

  expect(panel.isConnected).toBe(false)
})
