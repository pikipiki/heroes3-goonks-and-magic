import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createHallSession } from '../../generated/web/recruitment-hall-session.mjs'
import { flushAsync, simulateClock } from './simulated-clock-fixture.mjs'
import {
  ARCHER_ID,
  HALBERDIER_ID,
  PALADIN_ID,
  PIKEMAN_ID,
  TOWER_ID,
  hallFrame,
  stockOf,
} from './recruitment-fixtures.mts'
import type { HallSession } from '../../src/browser/recruitment-hall-session.types.mjs'

const PREVIEW_DELAY = 320
const ANSWER_LIMIT = 5000

const send = vi.fn()
const openBuildings = vi.fn()
const recruitAll = vi.fn()
const rememberPlace = vi.fn()

function openHall(): HallSession {
  const session = createHallSession({
    send,
    openBuildings,
    recruitAll,
    rememberPlace,
  })

  session.receive(hallFrame())

  return session
}

beforeEach(() => {
  simulateClock()
  vi.clearAllMocks()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('previews only the last form chosen, after a short pause', async () => {
  const { state, actions } = openHall()

  expect(state.read().selectedId).toBe(HALBERDIER_ID)

  actions.select(PIKEMAN_ID)
  actions.select(ARCHER_ID)
  actions.select(ARCHER_ID)
  actions.select(999)
  await flushAsync(PREVIEW_DELAY - 1)

  expect(send).not.toHaveBeenCalled()

  await flushAsync(1)

  expect(send).toHaveBeenCalledExactlyOnceWith(
    orderCodes.selectFortCreature,
    1,
    ARCHER_ID,
  )
})

it('keeps the quantity between one and the affordable stock', () => {
  const { state, actions } = openHall()

  actions.changeAmount(99)

  expect(state.read().amount).toBe(3)

  actions.changeAmount(0)

  expect(state.read().amount).toBe(1)

  actions.typeAmount('2.7')

  expect(state.read()).toMatchObject({ amount: 2, typed: '2.7' })

  actions.typeAmount('')

  expect(state.read()).toMatchObject({ amount: 1, typed: '' })

  actions.leaveAmount()

  expect(state.read()).toMatchObject({ amount: 1, typed: null })
})

it('buys the shown quantity once and waits for the stock of the family', async () => {
  const session = openHall()
  const { state, actions } = session

  actions.changeAmount(3)
  actions.purchase()
  await flushAsync(PREVIEW_DELAY)

  expect(send.mock.calls).toEqual([
    [orderCodes.selectFortCreature, 0, HALBERDIER_ID],
    [orderCodes.recruitCreatures, 0, HALBERDIER_ID, 3],
  ])
  expect(state.read().pending).toBe(true)

  session.receive(hallFrame({ turn: false }))

  expect(state.read().pending).toBe(true)

  session.receive(hallFrame(stockOf(2, 1)))

  expect(state.read()).toMatchObject({ pending: false, amount: 2 })
})

it('accepts a change of the garrison as an answer', () => {
  const session = openHall()

  session.actions.purchase()
  session.receive(hallFrame({ armies: [{ slots: [{ id: HALBERDIER_ID }] }] }))

  expect(session.state.read().pending).toBe(false)
})

it('gives the purchase back when the engine never answers', async () => {
  const session = openHall()

  session.actions.purchase()
  await flushAsync(ANSWER_LIMIT)
  session.settle()

  expect(session.state.read().pending).toBe(true)

  await flushAsync(1)
  session.settle()
  session.settle()

  expect(session.state.read().pending).toBe(false)
})

it('opens the sheet of a creature on a second quick press', async () => {
  const { actions } = openHall()

  await flushAsync(PREVIEW_DELAY)
  send.mockClear()
  actions.press(PIKEMAN_ID)
  actions.press(PIKEMAN_ID)
  await flushAsync(PREVIEW_DELAY)

  expect(send).toHaveBeenCalledExactlyOnceWith(
    orderCodes.inspectCreature,
    PIKEMAN_ID,
  )
  expect(rememberPlace).toHaveBeenCalledOnce()

  actions.press(PIKEMAN_ID)
  await flushAsync(500)
  actions.press(PIKEMAN_ID)

  expect(send).toHaveBeenCalledOnce()
})

it('leads to the missing dwelling of a locked form', () => {
  const session = openHall()
  const { actions } = session

  actions.unlock()

  expect(openBuildings).not.toHaveBeenCalled()

  actions.select(PALADIN_ID)
  actions.unlock()

  expect(openBuildings).toHaveBeenCalledExactlyOnceWith(
    TOWER_ID,
    'Paladin',
    PALADIN_ID,
  )
})

it('leaves the hall and forgets everything', async () => {
  const session = openHall()

  session.actions.close()
  session.actions.recruitAll()
  session.forget()
  session.actions.purchase()
  session.actions.unlock()
  session.receive(hallFrame({ fortFamilies: [], fortRows: [] }))
  await flushAsync(PREVIEW_DELAY)

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.closeCreature)
  expect(recruitAll).toHaveBeenCalledOnce()
  expect(openBuildings).not.toHaveBeenCalled()
  expect(session.state.read()).toMatchObject({ selectedId: null, families: [] })
})
