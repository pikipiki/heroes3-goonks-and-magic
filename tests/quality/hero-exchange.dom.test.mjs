import { expect, it, vi } from 'vitest'
import { canvasContext, pikeman } from './creature-presentation-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

it('reveals only compatible equipment slots and waits for the destination artifact', () => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  expect(menu.slot(1, 3)).toBeNull()
  menu.slot(0, 3).click()
  expect(menu.slot(1, 3).classList.contains('can-receive')).toBe(true)
  expect(menu.slot(0, 3).getAttribute('aria-label')).toContain('Lys <Rouge>')
  menu.slot(1, 3).click()
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(92, 0, 3, 3, 30, -1)
  expect(menu.slot(0, 3).disabled).toBe(true)

  const [origin, recipient] = state.heroExchange.heroes
  const artifact = origin.slots[0]
  origin.slots[0] = { ...artifact, id: -1, name: '' }
  recipient.slots[0] = artifact
  menu.exchange.update(state)
  expect(menu.select('.exchange-summary').textContent).toContain(
    'Transfert terminé.',
  )
  expect(menu.slot(1, 3).disabled).toBe(false)
})

it('keeps the last creature and unlocks a pending merge only at the expected count', () => {
  const state = heroExchangeState()
  const menu = mountExchange(state, 'en')
  menu.click('[data-exchange-tab="troops"]')
  menu.slot(0, 0).click()
  menu.slot(1, 0).click()
  expect(menu.select('.exchange-summary').textContent).toContain(
    'at least one creature',
  )
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    5,
    pikeman.id,
  )

  const [origin, recipient] = state.heroExchange.heroes
  origin.army.slots[0] = pikemen(1)
  recipient.army.slots[0] = pikemen(6)
  menu.exchange.update(state)
  expect(menu.slot(1, 0).disabled).toBe(true)
  recipient.army.slots[0] = pikemen(7)
  menu.exchange.update(state)
  expect(menu.select('.exchange-summary').textContent).toContain(
    'Transfer complete.',
  )
  expect(menu.slot(1, 0).disabled).toBe(false)
})

it('blocks withdrawal from an ally and allows donation to its own compatible stack', () => {
  const state = heroExchangeState({ troopsOnly: true })
  state.heroExchange.heroes[1].owned = false
  const menu = mountExchange(state)
  expect(menu.slot(1, 0).disabled).toBe(true)
  menu.slot(0, 0).click()
  expect(menu.slot(1, 0).disabled).toBe(false)
  menu.slot(1, 0).click()
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    5,
    pikeman.id,
  )
})

it('permits internal garrison moves while withdrawal is locked and replies with the native OK action', () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  state.heroExchange.heroes[0].withdrawAllowed = false
  const menu = mountExchange(state)
  menu.slot(0, 0).click()
  expect(menu.slot(1, 0).disabled).toBe(true)
  expect(menu.slot(0, 1).disabled).toBe(false)
  menu.slot(0, 1).click()
  menu.click('[data-exchange-confirm]')
  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    2,
    0,
    1,
    6,
    pikeman.id,
  )
  state.heroExchange.heroes[0].army.slots = [emptyStack(), pikemen(6)]
  menu.exchange.update(state)
  menu.click('[data-exchange-close]')
  expect(menu.command).toHaveBeenLastCalledWith(1)
  expect(menu.select('[data-exchange-close]').disabled).toBe(true)
})

it('waits for the full native count when swapping two stacks in a garrison', () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  const archers = { id: 2, name: 'Archers', count: 3 }
  const garrison = state.heroExchange.heroes[0].army
  garrison.slots[1] = archers

  const { click, command, exchange, select, slot } = mountExchange(state)
  slot(0, 0).click()
  slot(0, 1).click()
  expect(select('.exchange-summary').textContent).toContain(
    'Les deux troupes vont être échangées.',
  )
  expect(command).not.toHaveBeenCalled()

  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 2, 0, 1, 6, pikemen(6).id)
  expect(select('[data-exchange-close]').disabled).toBe(true)

  const partial = structuredClone(state)
  partial.heroExchange.heroes[0].army.slots = [archers, pikemen(5)]
  exchange.update(partial)
  expect(select('[data-exchange-close]').disabled).toBe(true)

  const complete = structuredClone(partial)
  complete.heroExchange.heroes[0].army.slots[1] = pikemen(6)
  exchange.update(complete)
  expect(select('.exchange-summary').textContent).toContain(
    'Transfert terminé.',
  )
  expect(select('[data-exchange-close]').disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})

it('recovers a timed-out transfer and stops accepting actions when the exchange leaves the screen', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const menu = mountExchange(state)
  menu.slot(0, 0).click()
  menu.slot(1, 0).click()
  menu.click('[data-exchange-confirm]')
  await vi.advanceTimersByTimeAsync(8000)
  expect(menu.select('.exchange-summary').textContent).toContain(
    'Transfert non confirmé',
  )
  expect(menu.select('[data-exchange-confirm]').disabled).toBe(false)
  expect(menu.exchange.hold({ mode: 'map', campaignPending: true })).toBe(true)
  expect(menu.select('[data-exchange-confirm]').disabled).toBe(true)
  menu.exchange.update(state)
  expect(menu.select('[data-exchange-confirm]').disabled).toBe(false)
  menu.exchange.update({ mode: 'map' })
  expect(menu.panel.isConnected).toBe(false)
  expect(menu.root.dataset.exchangeView).toBeUndefined()
})

it('paints hero portraits and preserves the engine-owned classic exchange', () => {
  const state = heroExchangeState()
  state.heroExchange.heroes[0].name = "Lys d'Erathia"
  state.heroExchange.heroes[0].portrait = { x: 8, y: 12, w: 40, h: 60 }
  const menu = mountExchange(state)
  expect(menu.panel.textContent).toContain("Lys d'Erathia")
  const context = canvasContext()
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 600
  expect(menu.exchange.paint(canvas)).toBe(true)
  expect(context.drawImage).toHaveBeenCalledWith(
    canvas,
    8,
    12,
    40,
    60,
    0,
    0,
    48,
    56,
  )
  state.heroExchange.classicOnly = true
  menu.exchange.update(state)
  expect(menu.exchange.classic).toBe(true)
  expect(menu.refresh).toHaveBeenCalledOnce()
  menu.exchange.showMobile()
  expect(menu.panel.isConnected).toBe(false)
  expect(menu.exchange.paint(canvas)).toBe(false)
})

it('preserves scroll and focus across a refreshed army snapshot', () => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  menu.click('[data-exchange-tab="troops"]')
  const inventory = menu.select('.exchange-inventories')
  const leftSide = inventory.querySelector('section')
  inventory.scrollTop = 90
  leftSide.scrollTop = 60
  leftSide.querySelector('.exchange-troop-grid').scrollTop = 40
  menu.slot(0, 0).focus()
  state.heroExchange.heroes[0].army.slots[0] = pikemen(7)
  menu.exchange.update(state)
  expect(document.activeElement).toBe(menu.slot(0, 0))
  expect(menu.select('.exchange-inventories').scrollTop).toBe(90)
  expect(menu.select('.exchange-inventories > section').scrollTop).toBe(60)
  expect(menu.select('.exchange-troop-grid').scrollTop).toBe(40)
  expect(menu.slot(0, 0).textContent).toContain('× 7')
})
