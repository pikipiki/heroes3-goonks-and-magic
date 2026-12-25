import { expect, it, vi } from 'vitest'
import { requestMaterialConfirmation } from '../../web/ui/material-components.mjs'
import {
  emptyStack,
  heroExchangeState,
  pikemen,
} from './hero-exchange-fixtures.mjs'
import { sendLateEvent } from './browser-signal-fixtures.mjs'
import { playExchange } from './hero-exchange-player-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

vi.mock(
  import('../../web/ui/material-components.mjs'),
  async (importOriginal) => ({
    ...(await importOriginal()),
    requestMaterialConfirmation: vi.fn(),
  }),
)

async function startConfirmation(openPrompt) {
  const confirmation = Promise.withResolvers()

  vi.mocked(requestMaterialConfirmation)
    .mockClear()
    .mockReturnValueOnce(confirmation.promise)
  await openPrompt()

  return { confirmation }
}

async function confirmPrompt({ confirmation }, label) {
  expect(requestMaterialConfirmation).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ confirmLabel: label }),
  )

  confirmation.resolve(true)
  await confirmation.promise
}

it('clears stale selections, shrinks split quantities and toggles slot deselection', async () => {
  const state = heroExchangeState({
    troopsOnly: true,
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        army: { needsLastStack: false, slots: [pikemen(8), emptyStack()] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: false, slots: [emptyStack(), emptyStack()] },
        slots: [],
      },
    ],
  })
  const { button, press, pick, act, quantity, selection, exchange } =
    playExchange(state, 'fr')

  await pick(0, 0)
  await pick(1, 0)
  await pick(1, 0)

  expect(button('confirm')).toBeNull()

  await pick(0, 0)

  expect(button('actions')).toBeNull()

  await pick(0, 0)
  await act('split')
  await press('reset')

  expect(quantity()).toBeNull()

  await press('reset')

  expect(button('actions')).toBeNull()

  await pick(0, 0)
  await pick(1, 0)

  const shrunk = structuredClone(state)

  shrunk.heroExchange.heroes[0].army.slots[0] = pikemen(3)
  exchange.update(shrunk)

  expect(button('confirm').textContent).toContain('Confirmer')

  const locked = structuredClone(shrunk)

  locked.turn = false
  exchange.update(locked)

  expect(button('confirm')).toBeNull()

  const removed = structuredClone(locked)

  removed.heroExchange.heroes[0].army.slots[0] = emptyStack()
  exchange.update(removed)

  expect(selection()).toBeNull()
})

it.each([
  {
    language: 'fr',
    troopsOnly: false,
    keepOne: 'Chaque héros doit garder au moins une créature.',
    swap: 'Les deux troupes vont changer de héros.',
  },
  {
    language: 'en',
    troopsOnly: true,
    keepOne: 'Each hero must keep at least one creature.',
    swap: 'Both units will swap places.',
  },
])(
  'protects the last creature but permits a swap in $language',
  async (scenario) => {
    const state = heroExchangeState({ troopsOnly: scenario.troopsOnly })

    state.heroExchange.heroes[0].army.slots = [pikemen(1)]
    state.heroExchange.heroes[1].army.slots = [pikemen(2), emptyStack()]

    const { slot, press, pick, openTab, command, exchange, panel } =
      playExchange(state, scenario.language)

    if (!scenario.troopsOnly) await openTab('troops')

    await pick(0, 0)

    expect(slot(1, 0).disabled).toBe(true)
    expect(panel.textContent).toContain(scenario.keepOne)
    expect(command).not.toHaveBeenCalled()

    const offeredSwap = structuredClone(state)

    offeredSwap.heroExchange.heroes[1].army.slots[0] = {
      id: 2,
      name: 'Archer',
      count: 2,
    }
    exchange.update(offeredSwap)

    expect(slot(1, 0).disabled).toBe(false)

    await pick(1, 0)

    expect(panel.textContent).toContain(scenario.swap)

    await press('confirm')

    expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 1, 1)
  },
)

function joiningArmies() {
  return heroExchangeState({
    troopsOnly: true,
    joining: true,
    heroes: [
      {
        id: 90,
        name: 'Waiting',
        owned: true,
        army: { needsLastStack: false, slots: [pikemen(5), pikemen(4)] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: true,
          slots: [pikemen(3), { id: 2, name: 'Archers', count: 2 }],
        },
        slots: [],
      },
    ],
  })
}

it('re-enables Skip after a confirmed close receives no response', async () => {
  const { button, press, command } = playExchange(joiningArmies(), 'en')
  const confirmation = await startConfirmation(() => press('skip'))

  await confirmPrompt(confirmation, 'Transfer nothing')

  expect(command).toHaveBeenCalledWith(1)

  await passTime(4000)

  expect(button('skip').disabled).toBe(false)
})

it.each(['changed offer', 'reopened exchange', 'paused exchange'])(
  'requires fresh confirmation to skip troops after a %s',
  async (change) => {
    const state = joiningArmies()
    const { button, press, command, exchange } = playExchange(state, 'en')
    const previous = await startConfirmation(() => press('skip'))

    const next = structuredClone(state)

    if (change === 'changed offer') {
      next.heroExchange.heroes[0].army.slots[0] = pikemen(7)
      exchange.update(next)
    } else if (change === 'reopened exchange') {
      exchange.update({ mode: 'map' })
      exchange.update(next)
    } else {
      expect(exchange.hold({ mode: 'map', campaignPending: true })).toBe(true)
    }

    await confirmPrompt(previous, 'Transfer nothing')

    expect(command).not.toHaveBeenCalled()

    exchange.update(next)

    expect(button('skip').disabled).toBe(false)

    const current = await startConfirmation(() => press('skip'))

    await confirmPrompt(current, 'Transfer nothing')

    expect(command).toHaveBeenCalledExactlyOnceWith(1)
  },
)

it('reports when dismissal receives no response', async () => {
  const { pick, act, command, panel } = playExchange(joiningArmies(), 'en')

  await pick(1, 0)

  const confirmation = await startConfirmation(() => act('dismiss'))

  await confirmPrompt(confirmation, 'Dismiss')

  expect(command).toHaveBeenCalledWith(113, 24, 0, pikemen(3).id, 3)

  await passTime(8000)

  expect(panel.textContent).toContain('Dismissal not confirmed. Retry.')
})

it('re-enables the final confirmation after troops join and the close times out', async () => {
  const state = joiningArmies()
  const { button, press, pick, exchange } = playExchange(state, 'en')

  await pick(0, 0)
  await pick(1, 0)
  await press('confirm')

  const afterMerge = structuredClone(state)

  afterMerge.heroExchange.heroes[0].army.slots[0] = emptyStack()
  afterMerge.heroExchange.heroes[1].army.slots[0] = pikemen(8)
  exchange.update(afterMerge)
  await press('joined')

  expect(button('joined').disabled).toBe(true)

  await passTime(4000)

  expect(button('joined').disabled).toBe(false)
})

it('handles hold during campaignPending, classicOnly switching, stale advice and canvas painting', async () => {
  const state = heroExchangeState({
    troopsOnly: true,
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        portrait: { x: 10, y: 20, w: 48, h: 56 },
        army: {
          needsLastStack: false,
          slots: [{ id: 12, name: 'Angels', count: 10, level: 7, value: 5000 }],
        },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: true,
          slots: [
            { id: 1, name: 'Peasants', count: 1, level: 1, value: 15 },
            { id: 2, name: 'Pikemen', count: 2, level: 1, value: 80 },
            { id: 3, name: 'Archers', count: 2, level: 2, value: 120 },
            { id: 4, name: 'Griffins', count: 2, level: 3, value: 240 },
            { id: 5, name: 'Swordsmen', count: 2, level: 4, value: 360 },
            { id: 6, name: 'Monks', count: 2, level: 5, value: 480 },
            { id: 7, name: 'Cavaliers', count: 2, level: 6, value: 900 },
          ],
        },
        slots: [],
      },
    ],
  })
  const { button, press, selection, exchange } = playExchange(state, 'en')

  const drawImage = vi.fn()
  const origGetContext = HTMLCanvasElement.prototype.getContext

  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({ drawImage }))

  const sourceCanvas = { width: 800, height: 600 }

  expect(exchange.paint(sourceCanvas)).toBe(true)
  expect(drawImage).toHaveBeenCalled()

  expect(exchange.hold({ mode: 'map', campaignPending: false })).toBe(false)
  expect(exchange.hold({ mode: 'map', campaignPending: true })).toBe(true)
  expect(exchange.paint(sourceCanvas)).toBe(true)

  exchange.update(state)

  expect(button('close').disabled).toBe(false)

  await press('advice')

  const preselect = button('preselect')
  const staleState = structuredClone(state)

  staleState.turn = false
  exchange.update(staleState)
  sendLateEvent(preselect, 'click')

  expect(selection()).toBeNull()

  const classicOnlyState = structuredClone(state)

  classicOnlyState.heroExchange.classicOnly = true
  exchange.update(classicOnlyState)

  expect(exchange.classic).toBe(true)
  expect(exchange.paint(sourceCanvas)).toBe(false)

  exchange.showMobile()

  expect(exchange.classic).toBe(true)

  const mobileAgain = structuredClone(state)

  mobileAgain.heroExchange.classicOnly = false
  exchange.update(mobileAgain)
  exchange.showMobile()

  expect(exchange.classic).toBe(false)

  HTMLCanvasElement.prototype.getContext = origGetContext
})
