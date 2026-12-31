import { screen, within } from 'storybook/test'
import { expect, it } from 'vitest'
import { exchangePlayer } from './exchange-player-fixtures.mts'
import { canvasContext, pikeman } from './creature-presentation-fixtures.mts'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mts'
import { passTime } from './simulated-time-fixture.mts'

it('reveals only compatible equipment slots and waits for the destination artifact', async (): Promise<void> => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  expect(player.stack(1, 0)).toBeUndefined()

  await player.pick('Lys <Rouge>', 'Hache')

  const currentStackAfterPick = player.stack(1, 0)

  if (currentStackAfterPick === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStackAfterPick.classList.contains('can-receive')).toBe(true)

  await player.tap(1, 0)
  await player.confirm()

  expect(menu.command).toHaveBeenCalledExactlyOnceWith(92, 0, 3, 3, 30, -1)

  const currentStack28 = player.stack(0, 0)

  if (currentStack28 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack28.disabled).toBe(true)

  const [origin, recipient] = state.heroExchange.heroes
  const artifact = origin.slots[0]

  if (artifact === undefined) {
    throw new Error('Missing artifact')
  }

  origin.slots[0] = { ...artifact, id: -1, name: '' }
  recipient.slots[0] = artifact
  menu.exchange.update(state)

  expect(player.summary()).toContain('Transfert terminé.')

  const currentStack38 = player.stack(1, 0)

  if (currentStack38 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack38.disabled).toBe(false)
})

it('keeps the last creature and unlocks a pending merge only at the expected count', async (): Promise<void> => {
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

  const currentStack69 = player.stack(1, 0)

  if (currentStack69 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack69.disabled).toBe(true)

  recipient.army.slots[0] = pikemen(7)
  menu.exchange.update(state)

  expect(player.summary()).toContain('Transfer complete.')

  const currentStack75 = player.stack(1, 0)

  if (currentStack75 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack75.disabled).toBe(false)
})

it('blocks withdrawal from an ally and allows donation to its own compatible stack', async (): Promise<void> => {
  const state = heroExchangeState({ troopsOnly: true })

  state.heroExchange.heroes[1].owned = false

  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  const currentStack86 = player.stack(1, 0)

  if (currentStack86 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack86.disabled).toBe(true)

  await player.tap(0, 0)

  const currentStack90 = player.stack(1, 0)

  if (currentStack90 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack90.disabled).toBe(false)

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

it('permits internal garrison moves while withdrawal is locked and replies with the native OK action', async (): Promise<void> => {
  const state = heroExchangeState({ troopsOnly: true, garrison: true })

  state.heroExchange.heroes[0].withdrawAllowed = false

  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.tap(0, 0)

  const currentStack115 = player.stack(1, 0)

  if (currentStack115 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack115.disabled).toBe(true)

  const currentStack116 = player.stack(0, 1)

  if (currentStack116 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack116.disabled).toBe(false)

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

  const currentClose135 = player.close()

  if (currentClose135 === null) {
    throw new Error('Missing close control')
  }

  expect(currentClose135.disabled).toBe(true)
})

it('waits for the full native count when swapping two stacks in a garrison', async (): Promise<void> => {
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

  const currentClose157 = player.close()

  if (currentClose157 === null) {
    throw new Error('Missing close control')
  }

  expect(currentClose157.disabled).toBe(true)

  const partial = structuredClone(state)

  partial.heroExchange.heroes[0].army.slots = [archers, pikemen(5)]
  exchange.update(partial)

  const currentClose164 = player.close()

  if (currentClose164 === null) {
    throw new Error('Missing close control')
  }

  expect(currentClose164.disabled).toBe(true)

  const complete = structuredClone(partial)

  complete.heroExchange.heroes[0].army.slots[1] = pikemen(6)
  exchange.update(complete)

  expect(player.summary()).toContain('Transfert terminé.')

  const currentClose172 = player.close()

  if (currentClose172 === null) {
    throw new Error('Missing close control')
  }

  expect(currentClose172.disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})

it('recovers a timed-out transfer and stops accepting actions when the exchange leaves the screen', async (): Promise<void> => {
  const state = heroExchangeState({ troopsOnly: true })
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.tap(0, 0)
  await player.tap(1, 0)
  await player.confirm()
  await passTime(8000)

  expect(player.summary()).toContain('Transfert non confirmé')

  const currentConfirmation187 = player.confirmation()

  if (currentConfirmation187 === null) {
    throw new Error('Missing confirmation control')
  }

  expect(currentConfirmation187.disabled).toBe(false)
  expect(menu.exchange.hold({ mode: 'map', campaignPending: true })).toBe(true)

  const currentConfirmation189 = player.confirmation()

  if (currentConfirmation189 === null) {
    throw new Error('Missing confirmation control')
  }

  expect(currentConfirmation189.disabled).toBe(true)

  menu.exchange.update(state)

  const currentConfirmation193 = player.confirmation()

  if (currentConfirmation193 === null) {
    throw new Error('Missing confirmation control')
  }

  expect(currentConfirmation193.disabled).toBe(false)

  menu.exchange.update({ mode: 'map' })

  if (menu.panel === null) {
    throw new Error('Missing exchange panel')
  }

  expect(menu.panel.isConnected).toBe(false)
  expect(menu.root.dataset.exchangeView).toBeUndefined()
})

it('paints hero portraits and preserves the engine-owned classic exchange', async (): Promise<void> => {
  const state = heroExchangeState()

  state.heroExchange.heroes[0].name = "Lys d'Erathia"
  state.heroExchange.heroes[0].portrait = { x: 8, y: 12, w: 40, h: 60 }

  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  if (menu.panel === null) {
    throw new Error('Missing exchange panel')
  }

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

  if (menu.panel === null) {
    throw new Error('Missing exchange panel')
  }

  expect(menu.panel.isConnected).toBe(false)
  expect(menu.exchange.paint(canvas)).toBe(false)
})

it('preserves scroll and focus across a refreshed army snapshot', async (): Promise<void> => {
  const state = heroExchangeState()
  const menu = mountExchange(state)
  const player = exchangePlayer(menu.panel)

  await player.army()

  const areas = (): Element[] => {
    if (menu.panel === null) {
      throw new Error('Missing exchange panel')
    }

    const [hero] = within(menu.panel).getAllByRole<HTMLElement>('region')

    if (hero === undefined) {
      throw new Error('Missing region')
    }

    if (hero.parentElement === null) {
      throw new Error('Missing region parent')
    }

    if (hero.lastElementChild === null) {
      throw new Error('Missing region content')
    }

    return [hero.parentElement, hero, hero.lastElementChild]
  }

  const offsets = [90, 60, 40]

  areas().forEach((area, index): void => {
    if (offsets[index] === undefined) {
      throw new Error('Missing scroll offset')
    }

    area.scrollTop = offsets[index]
  })

  const currentStack261 = player.stack(0, 0)

  if (currentStack261 === undefined) {
    throw new Error('Missing stack control')
  }

  currentStack261.focus()
  state.heroExchange.heroes[0].army.slots[0] = pikemen(7)
  menu.exchange.update(state)

  expect(document.activeElement).toBe(player.stack(0, 0))
  expect(areas().map((area): number => area.scrollTop)).toEqual(offsets)

  const currentStack267 = player.stack(0, 0)

  if (currentStack267 === undefined) {
    throw new Error('Missing stack control')
  }

  expect(currentStack267.textContent).toContain('× 7')
})
