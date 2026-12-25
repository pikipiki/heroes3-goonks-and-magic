import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { createMarketSession } from '../../generated/web/market-actions.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mjs'
import type { MarketState } from '../../src/browser/engine/market-schema.mts'
import type { MarketSession } from '../../src/browser/market-actions.types.mjs'

const WOOD = 0
const GOLD = 6
const UNKNOWN = 99
const MARKET: MarketState = {
  turn: true,
  resources: [20, 0, 10, 0, 0, 0, 25000],
  resourceTypes: [],
  marketQuotes: [
    [WOOD, GOLD, 2, 25],
    [UNKNOWN, GOLD, 1, 25],
  ],
}

const TRADED: MarketState = {
  ...MARKET,
  resources: [18, 0, 10, 0, 0, 0, 25025],
}

const send = vi.fn()

function openSession(market: MarketState = MARKET): MarketSession {
  const session = createMarketSession(send)

  session.receive(market)
  session.actions.choose('give', WOOD)
  session.actions.choose('receive', GOLD)

  return session
}

beforeEach(() => {
  send.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

it('keeps an exchange that the engine confirms while it is sent', async () => {
  const limits = controlNetworkLimits()
  const { state, actions, receive } = openSession()

  send.mockImplementation(() => receive(TRADED))
  actions.trade()

  expect(send).toHaveBeenCalledExactlyOnceWith(
    orderCodes.tradeResources,
    WOOD,
    GOLD,
    1,
    2,
    25,
  )
  expect(state.read().draft).toMatchObject({ lots: 1, status: 'success' })

  await passLimits(limits)

  expect(state.read().draft.status).toBe('success')
})

it('reports an exchange that the engine never confirms', async () => {
  const limits = controlNetworkLimits()
  const { state, actions } = openSession()

  actions.trade()

  expect(state.read().draft.status).toBe('waiting')

  actions.trade()

  expect(send).toHaveBeenCalledOnce()

  await passLimits(limits)

  expect(state.read().draft.status).toBe('timeout')
})

it('sends nothing outside the turn or without enough stock', () => {
  openSession({ ...MARKET, turn: false }).actions.trade()
  openSession({ ...MARKET, resources: [1] }).actions.trade()
  createMarketSession(send).actions.trade()

  const { actions } = openSession()

  actions.choose('give', UNKNOWN)
  actions.trade()

  expect(send).not.toHaveBeenCalled()
})

it('ignores a typed count without an offer', () => {
  const { state, actions }: MarketSession = createMarketSession(send)

  actions.typeLots('3')

  expect(state.read().draft).toMatchObject({ lots: 1, typed: '3' })
})
