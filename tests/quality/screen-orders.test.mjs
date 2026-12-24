import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createOrderWait } from '../../web/engine/order-wait.mjs'
import * as orders from '../../web/screen-orders.mjs'

beforeEach(() => vi.useFakeTimers({ now: 1000 }))
afterEach(() => vi.useRealTimers())

const outcomeOf = (wait, state) => wait.settle(state)?.outcome ?? null

it('keeps an order until the engine state shows its effect', () => {
  const wait = createOrderWait({ isObserved: ({ done }) => done })
  expect(wait.settle({ done: true })).toBeNull()
  wait.begin({ id: 4 })
  expect(wait.pending).toEqual({ id: 4, started: 1000 })
  expect(wait.settle({ done: false })).toBeNull()
  vi.advanceTimersByTime(86_400_000)
  expect(wait.settle({ done: true })).toEqual({
    outcome: 'observed',
    order: { id: 4, started: 1000 },
  })
  expect(wait.pending).toBeNull()
})

it('prefers abandoning, then expiring, to a late answer', () => {
  const wait = createOrderWait({
    lifetime: 50,
    isAbandoned: ({ left }) => left,
    isObserved: () => true,
  })
  wait.begin({})
  vi.advanceTimersByTime(51)
  expect(outcomeOf(wait, { left: true })).toBe('abandoned')
  wait.begin({})
  vi.advanceTimersByTime(51)
  expect(outcomeOf(wait, {})).toBe('expired')
  wait.begin({})
  vi.advanceTimersByTime(50)
  expect(outcomeOf(wait, {})).toBe('observed')
})

it('confirms a recruitment once every new troop has arrived', () => {
  const wait = orders.createRecruitmentWait()
  const garrison = [{ id: 7, count: 3 }, null, { id: 7, count: 2 }]
  expect(orders.troopCount(garrison, 7)).toBe(5)
  wait.begin({ id: 7, name: 'Pikeman', amount: 4, before: 5 })
  expect(wait.settle([...garrison, { id: 8, count: 9 }])).toBeNull()
  expect(outcomeOf(wait, [...garrison, { id: 7, count: 4 }])).toBe('observed')
  wait.begin({ id: 7, name: 'Pikeman', amount: 4, before: 5 })
  wait.forget()
  expect(wait.pending).toBeNull()
})

it.each([
  ['faction', orders.createFactionWait, 'selectedFaction'],
  ['difficulty', orders.createDifficultyWait, 'difficulty'],
])('waits for the chosen %s in the lobby only', (_name, create, field) => {
  const wait = create()
  wait.begin({ value: 2 })
  expect(wait.settle({ mode: 'lobby', [field]: 1 })).toBeNull()
  expect(outcomeOf(wait, { mode: 'lobby', [field]: 2 })).toBe('observed')
  wait.begin({ value: 2 })
  expect(outcomeOf(wait, { mode: 'menu', [field]: 2 })).toBe('abandoned')
})

it.each([
  ['the path is ready', {}, 1500, 'observed'],
  ['the path is not ready', { hasPath: false }, 1500, null],
  ['the path comes too late', {}, 1501, 'expired'],
  ['the turn has ended', { turn: false }, 0, 'abandoned'],
  ['another hero is selected', { heroId: 9 }, 0, 'abandoned'],
  ['the map is closed', { mode: 'town' }, 0, 'abandoned'],
])('moves the hero only when %s', (_name, change, elapsed, outcome) => {
  const wait = orders.createHeroMoveWait()
  wait.begin({ heroId: 3 })
  vi.advanceTimersByTime(elapsed)
  const ready = { mode: 'map', turn: true, heroId: 3, hasPath: true }
  expect(outcomeOf(wait, { ...ready, ...change })).toBe(outcome)
})

const tavern = { id: 5, name: 'Tavern', built: true }

it.each([
  ['shows the finished building', {}, 10_000, 'observed'],
  [
    'waits while it is unbuilt',
    { buildings: [{ ...tavern, built: false }] },
    0,
    null,
  ],
  ['waits without a building list', { buildings: undefined }, 0, null],
  ['ignores another town', { armyTownId: 2 }, 0, null],
  ['ignores another screen', { mode: 'map' }, 0, null],
  ['stops waiting after ten seconds', {}, 10_001, 'expired'],
])('%s', (_name, change, elapsed, outcome) => {
  const wait = orders.createConstructionWait()
  wait.begin({ town: 1, id: 5 })
  vi.advanceTimersByTime(elapsed)
  const town = { mode: 'town', armyTownId: 1, buildings: [tavern] }
  expect(outcomeOf(wait, { ...town, ...change })).toBe(outcome)
})
