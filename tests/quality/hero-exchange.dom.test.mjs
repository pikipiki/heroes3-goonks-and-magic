import { screen, within } from 'storybook/test'
import { expect, it } from 'vitest'
import { exchangePlayer } from './exchange-player-fixtures.mjs'
import { canvasContext, pikeman } from './creature-presentation-fixtures.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

it('reveals only compatible equipment slots and waits for the destination artifact', async () => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  expect(player.stack(1, 0)).toBeUndefined()

  await player.pick('Lys <Rouge>', 'Hache')

  expect(player.stack(1, 0).classList.contains('can-receive')).toBe(true)

  await player.tap(1, 0)
  await player.confirm()

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(92, 0, 3, 3, 30, -1)
  expect(player.stack(0, 0).disabled).toBe(true)

  const [origin, recipient] = state.heroExchange.heroes
  const artifact = origin.slots[0]

  origin.slots[0] = { ...artifact, id: -1, name: '' }
  recipient.slots[0] = artifact
  menu.exchange.update(state)

  expect(player.summary()).toContain('Transfert terminé.')
  expect(player.stack(1, 0).disabled).toBe(false)
})

it('keeps the last creature and unlocks a pending merge only at the expected count', async () => {
  const state = heroExchangeState()
  const menu = mountExchange(state, 'en')
  const player = exchangePlayer(menu.panel)

  await player.army()
  await player.tap(0, 0)
  await player.tap(1, 0)

  expect(player.summary()).toContain('at least one creature')

  await player.confirm()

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

  expect(player.stack(1, 0).disabled).toBe(true)

  recipient.army.slots[0] = pikemen(7)
  menu.exchange.update(state)

  expect(player.summary()).toContain('Transfer complete.')
  expect(player.stack(1, 0).disabled).toBe(false)
})

it('blocks withdrawal from an ally and allows donation to its own compatible stack', async () => {
  const state = heroExchangeState({ troopsOnly: true })

  state.heroExchange.heroes[1].owned = false

  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  expect(player.stack(1, 0).disabled).toBe(true)

  await player.tap(0, 0)

  expect(player.stack(1, 0).disabled).toBe(false)

  await player.tap(1, 0)
  await player.confirm()

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(
    94,
    0,
    0,
    0,
    5,
    pikeman.id,
  )
})

it('permits internal garrison moves while withdrawal is locked and replies with the native OK action', async () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })

  state.heroExchange.heroes[0].withdrawAllowed = false

  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.tap(0, 0)

  expect(player.stack(1, 0).disabled).toBe(true)
  expect(player.stack(0, 1).disabled).toBe(false)

  await player.tap(0, 1)
  await player.confirm()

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
  await player.leave()

  expect(menu.command).toHaveBeenLastCalledWith(1)
  expect(player.close().disabled).toBe(true)
})

it('waits for the full native count when swapping two stacks in a garrison', async () => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })
  const archers = { id: 2, name: 'Archers', count: 3 }
  const garrison = state.heroExchange.heroes[0].army

  garrison.slots[1] = archers

  const { command, exchange, panel } = mountExchange(state)
  const player = exchangePlayer(panel)

  await player.tap(0, 0)
  await player.tap(0, 1)

  expect(player.summary()).toContain('Les deux troupes vont être échangées.')
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 2, 0, 1, 6, pikemen(6).id)
  expect(player.close().disabled).toBe(true)

  const partial = structuredClone(state)

  partial.heroExchange.heroes[0].army.slots = [archers, pikemen(5)]
  exchange.update(partial)

  expect(player.close().disabled).toBe(true)

  const complete = structuredClone(partial)

  complete.heroExchange.heroes[0].army.slots[1] = pikemen(6)
  exchange.update(complete)

  expect(player.summary()).toContain('Transfert terminé.')
  expect(player.close().disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})

it('recovers a timed-out transfer and stops accepting actions when the exchange leaves the screen', async () => {
  const state = heroExchangeState({ troopsOnly: true })
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.tap(0, 0)
  await player.tap(1, 0)
  await player.confirm()
  await passTime(8000)

  expect(player.summary()).toContain('Transfert non confirmé')
  expect(player.confirmation().disabled).toBe(false)
  expect(menu.exchange.hold({ mode: 'map', campaignPending: true })).toBe(true)
  expect(player.confirmation().disabled).toBe(true)

  menu.exchange.update(state)

  expect(player.confirmation().disabled).toBe(false)

  menu.exchange.update({ mode: 'map' })

  expect(menu.panel.isConnected).toBe(false)
  expect(menu.root.dataset.exchangeView).toBeUndefined()
})

it('paints hero portraits and preserves the engine-owned classic exchange', async () => {
  const state = heroExchangeState()

  state.heroExchange.heroes[0].name = "Lys d'Erathia"
  state.heroExchange.heroes[0].portrait = { x: 8, y: 12, w: 40, h: 60 }

  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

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

it('preserves scroll and focus across a refreshed army snapshot', async () => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.army()

  const areas = () => {
    const [hero] = within(menu.panel).getAllByRole('region')

    return [hero.parentElement, hero, hero.lastElementChild]
  }

  const offsets = [90, 60, 40]

  areas().forEach((area, index) => {
    area.scrollTop = offsets[index]
  })
  player.stack(0, 0).focus()
  state.heroExchange.heroes[0].army.slots[0] = pikemen(7)
  menu.exchange.update(state)

  expect(document.activeElement).toBe(player.stack(0, 0))
  expect(areas().map((area) => area.scrollTop)).toEqual(offsets)
  expect(player.stack(0, 0).textContent).toContain('× 7')
})
