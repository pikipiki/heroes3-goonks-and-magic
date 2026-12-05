import { expect, it, vi } from 'vitest'
import { requestMaterialConfirmation } from '../../web/ui/material-components.mjs'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'

vi.mock(
  import('../../web/ui/material-components.mjs'),
  async (importOriginal) => ({
    ...(await importOriginal()),
    requestMaterialConfirmation: vi.fn(),
  }),
)

function startConfirmation(openPrompt) {
  const confirmation = Promise.withResolvers()
  vi.mocked(requestMaterialConfirmation)
    .mockClear()
    .mockReturnValueOnce(confirmation.promise)
  openPrompt()
  return confirmation
}

async function confirmPrompt(confirmation, label) {
  expect(requestMaterialConfirmation).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ confirmLabel: label }),
  )
  confirmation.resolve(true)
  await confirmation.promise
}

it('clears stale selections, shrinks split quantities and toggles slot deselection', () => {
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
  const { exchange, select, click, slot } = mountExchange(state, 'fr')

  slot(0, 0).click()
  slot(1, 0).click()
  slot(1, 0).click()
  expect(select('[data-exchange-confirm]')).toBeNull()
  slot(0, 0).click()
  expect(select('[data-exchange-actions]')).toBeNull()

  slot(0, 0).click()
  click('[data-exchange-actions]')
  select('.exchange-actions-menu [data-exchange-split]').click()
  click('[data-exchange-reset]')
  expect(select('[data-exchange-quantity]')).toBeNull()
  click('[data-exchange-reset]')
  expect(select('[data-exchange-actions]')).toBeNull()

  slot(0, 0).click()
  slot(1, 0).click()
  const shrunk = structuredClone(state)
  shrunk.heroExchange.heroes[0].army.slots[0] = pikemen(3)
  exchange.update(shrunk)
  expect(select('[data-exchange-confirm]').textContent).toContain('Confirmer')

  const locked = structuredClone(shrunk)
  locked.turn = false
  exchange.update(locked)
  expect(select('[data-exchange-confirm]')).toBeNull()

  const removed = structuredClone(locked)
  removed.heroExchange.heroes[0].army.slots[0] = emptyStack()
  exchange.update(removed)
  expect(select('.exchange-summary h3')).toBeNull()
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
])('protects the last creature but permits a swap in $language', (scenario) => {
  const state = heroExchangeState({ troopsOnly: scenario.troopsOnly })
  state.heroExchange.heroes[0].army.slots = [pikemen(1)]
  state.heroExchange.heroes[1].army.slots = [pikemen(2), emptyStack()]
  const { exchange, command, select, click, slot } = mountExchange(
    state,
    scenario.language,
  )
  if (!scenario.troopsOnly) click('[data-exchange-tab="troops"]')

  slot(0, 0).click()
  expect(slot(1, 0).disabled).toBe(true)
  expect(select('.exchange-summary').textContent).toContain(scenario.keepOne)
  expect(command).not.toHaveBeenCalled()

  const offeredSwap = structuredClone(state)
  offeredSwap.heroExchange.heroes[1].army.slots[0] = {
    id: 2,
    name: 'Archer',
    count: 2,
  }
  exchange.update(offeredSwap)
  expect(slot(1, 0).disabled).toBe(false)
  slot(1, 0).click()
  expect(select('.exchange-summary').textContent).toContain(scenario.swap)
  click('[data-exchange-confirm]')
  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 0, 1, 1)
})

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
  const { command, select, click } = mountExchange(joiningArmies(), 'en')
  const confirmation = startConfirmation(() => click('[data-exchange-skip]'))
  await confirmPrompt(confirmation, 'Transfer nothing')
  expect(command).toHaveBeenCalledWith(1)
  vi.advanceTimersByTime(4000)
  expect(select('[data-exchange-skip]').disabled).toBe(false)
})

it.each(['changed offer', 'reopened exchange', 'paused exchange'])(
  'requires fresh confirmation to skip troops after a %s',
  async (change) => {
    const state = joiningArmies()
    const { exchange, command, select, click } = mountExchange(state, 'en')
    const previous = startConfirmation(() => click('[data-exchange-skip]'))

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
    expect(select('[data-exchange-skip]').disabled).toBe(false)

    const current = startConfirmation(() => click('[data-exchange-skip]'))
    await confirmPrompt(current, 'Transfer nothing')
    expect(command).toHaveBeenCalledExactlyOnceWith(1)
  },
)

it('reports when dismissal receives no response', async () => {
  const { command, select, click, slot } = mountExchange(joiningArmies(), 'en')
  slot(1, 0).click()
  click('[data-exchange-actions]')
  const confirmation = startConfirmation(() =>
    select('.exchange-actions-menu [data-exchange-dismiss]').click(),
  )
  await confirmPrompt(confirmation, 'Dismiss')
  expect(command).toHaveBeenCalledWith(113, 24, 0, pikemen(3).id, 3)
  vi.advanceTimersByTime(8000)
  expect(select('.exchange-summary').textContent).toContain(
    'Dismissal not confirmed. Retry.',
  )
})

it('re-enables the final confirmation after troops join and the close times out', () => {
  const state = joiningArmies()
  const { exchange, select, click, slot } = mountExchange(state, 'en')
  slot(0, 0).click()
  slot(1, 0).click()
  click('[data-exchange-confirm]')
  const afterMerge = structuredClone(state)
  afterMerge.heroExchange.heroes[0].army.slots[0] = emptyStack()
  afterMerge.heroExchange.heroes[1].army.slots[0] = pikemen(8)
  exchange.update(afterMerge)
  click('[data-exchange-commit-joined]')
  expect(select('[data-exchange-commit-joined]').disabled).toBe(true)
  vi.advanceTimersByTime(4000)
  expect(select('[data-exchange-commit-joined]').disabled).toBe(false)
})

it('handles hold during campaignPending, classicOnly switching, stale advice and canvas painting', () => {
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
  const { exchange, panel, select } = mountExchange(state, 'en')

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
  expect(select('[data-exchange-close]').disabled).toBe(false)

  select('[data-exchange-advice="0:0"]').click()
  const staleState = structuredClone(state)
  staleState.turn = false
  exchange.update(staleState)
  panel.querySelector('dialog.exchange-advice-dialog .primary')?.click()
  expect(select('.exchange-summary h3')).toBeNull()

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
