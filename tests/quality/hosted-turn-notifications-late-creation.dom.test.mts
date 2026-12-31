import { requireFixture } from './node-fixture.mts'

declare const window: { Module?: unknown; goonkGameMenuState?: unknown }

import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  createMockRuntime,
  defaultPool,
  flushAsync,
  installDomStubs,
  jsonResponse,
  legacyCode,
  matchId,
  mountHosted,
  secondMatchId,
  shortCode,
  storageKey,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'

beforeEach(() => {
  simulateClock()
  localStorage.clear()
  installDomStubs()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  delete window.Module
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

const catalogue = {
  scenarios: [{ id: 'duel', name: 'Duel', width: 36, castles: [[], []] }],
  turnMinutes: [0],
}

it('does not check alerts for a late creation while a saved game is resuming', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify([
      { endpoint: defaultPool, matchId: secondMatchId, token: legacyCode },
    ]),
  )

  const creation = Promise.withResolvers()
  const fetchMatch = vi.fn(
    (url: string | URL, options: { method?: string } = {}) => {
      const target = new URL(url)

      if (target.pathname === '/hosted/matches') {
        return options.method === 'POST'
          ? creation.promise
          : Promise.resolve(jsonResponse(catalogue))
      }

      return target.searchParams.has('attempt')
        ? new Promise(() => {})
        : Promise.resolve(jsonResponse({}, 404))
    },
  )

  vi.stubGlobal('fetch', fetchMatch)
  window.Module = createMockRuntime().runtime

  const { controller } = mountHosted({ language: 'en' })

  const press = (name: string | RegExp): boolean =>
    controller.activate(screen.getByRole('button', { name }))

  press('Create new game')
  await flushAsync()
  press('Create match and get code')
  controller.back()
  press('My games (1)')
  press(/^Hosted game/)
  await flushAsync()
  press('Resume match')
  fetchMatch.mockClear()

  creation.resolve(
    jsonResponse({ matchId, hostToken: shortCode, roomCode: 'ABCD' }, 201),
  )
  await flushAsync()

  const storedGames1 = localStorage.getItem(storageKey)

  if (storedGames1 === null) {
    throw new Error('Missing saved games')
  }

  const createdGames = requireFixture(JSON.parse(storedGames1), 'hostedGames')

  expect(createdGames[0].matchId).toBe(matchId)
  expect(
    fetchMatch.mock.calls.filter(([url]) => String(url).includes('alerts=1')),
  ).toEqual([])

  controller.dispose()
})
