import { required } from '../../src/browser/required-value.mts'

declare const window: { Module?: unknown; goonkGameMenuState?: unknown }

import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultPool,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  secondMatchId,
  shortCode,
  storageKey,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'
import { emptyLibrary, savedGameButton } from './hosted-player-fixtures.mts'

import type { HostedRequest } from './hosted-turn-notifications-fixtures.types.mts'

const secondCode = 'WXYZ1234ABCD'
const savedGames = [
  { endpoint: defaultPool, matchId, token: shortCode, name: 'First game' },
  {
    endpoint: defaultPool,
    matchId: secondMatchId,
    token: secondCode,
    name: 'Second game',
  },
]

beforeEach(() => {
  simulateClock()
  installDomStubs()
  localStorage.setItem(storageKey, JSON.stringify(savedGames))
})

afterEach(() => {
  for (const host of [...document.body.children]) {
    disposeMaterialRoot(host, false)
    host.remove()
  }

  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('stops polling the remaining games when leaving the saved games list', async () => {
  const firstPreview = Promise.withResolvers()
  const fetchPreview = vi.fn().mockReturnValueOnce(firstPreview.promise)

  vi.stubGlobal('fetch', fetchPreview)

  const { container, controller } = mountHosted({ language: 'en' })

  const gamesOpened = controller.activate(
    required(buttonByText(container, 'My games (2)'), 'game control'),
  )

  expect(gamesOpened).toBe(true)
  expect(fetchPreview).toHaveBeenCalledExactlyOnceWith(
    `${defaultPool}?preview=1`,
    expect.objectContaining({
      headers: { Authorization: `Bearer ${shortCode}` },
    }),
  )
  expect(controller.back()).toBe(true)

  firstPreview.resolve(
    jsonResponse({ matchId, players: 2, connectedPlayers: 1 }),
  )
  await flushAsync(15001)

  expect(fetchPreview).toHaveBeenCalledTimes(1)
  expect(controller.back()).toBe(false)

  const storedGames1 = required(localStorage.getItem(storageKey), 'saved games')

  expect(JSON.parse(storedGames1)).toEqual(savedGames)

  controller.dispose()
})

it('forgets only the expired game from the saved games list', async () => {
  const fetchPreview = vi.fn((url: string | URL, options: HostedRequest) => {
    expect(url).toBe(`${defaultPool}?preview=1`)

    return Promise.resolve(
      options.headers.Authorization === `Bearer ${shortCode}`
        ? jsonResponse({ matchId, players: 2, connectedPlayers: 1 })
        : jsonResponse({}, 401),
    )
  })

  vi.stubGlobal('fetch', fetchPreview)

  const { container, controller } = mountHosted({ language: 'en' })

  controller.activate(
    required(buttonByText(container, 'My games (2)'), 'game control'),
  )
  await flushAsync()

  const remaining = required(
    savedGameButton(container, matchId),
    'remaining game',
  )

  expect(remaining.textContent).toContain('1/2 players connected')
  expect(savedGameButton(container, secondMatchId)).toBeNull()
  expect(fetchPreview).toHaveBeenCalledTimes(2)

  const storedGames2 = required(localStorage.getItem(storageKey), 'saved games')

  expect(JSON.parse(storedGames2)).toEqual([savedGames[0]])

  controller.dispose()
})

it('marks presence unverified after a network failure and restores it on the next poll', async () => {
  localStorage.setItem(storageKey, JSON.stringify([savedGames[0]]))

  const preview = (connectedPlayers: number): ReturnType<typeof jsonResponse> =>
    jsonResponse({ matchId, players: 2, connectedPlayers })

  const fetchPreview = vi
    .fn<(address: string, options: HostedRequest) => Promise<unknown>>()
    .mockResolvedValueOnce(preview(1))
    .mockRejectedValueOnce(new TypeError('Network unavailable'))
    .mockResolvedValueOnce(preview(2))

  vi.stubGlobal('fetch', fetchPreview)

  const { container, controller } = mountHosted({ language: 'en' })

  const game = (): HTMLButtonElement =>
    required(savedGameButton(container, matchId), 'saved game')

  try {
    controller.activate(
      required(buttonByText(container, 'My games (1)'), 'game control'),
    )
    await flushAsync()

    expect(game().textContent).toContain('1/2 players connected')

    await flushAsync(15000)

    expect(game().textContent).toContain('Presence unverified')

    const storedGames3 = required(
      localStorage.getItem(storageKey),
      'saved games',
    )

    expect(JSON.parse(storedGames3)).toEqual([savedGames[0]])

    await flushAsync(15000)

    expect(game().textContent).toContain('2/2 players connected')
    expect(fetchPreview).toHaveBeenCalledTimes(3)

    for (const [url, options] of fetchPreview.mock.calls) {
      expect(url).toBe(`${defaultPool}?preview=1`)
      expect(options.headers.Authorization).toBe(`Bearer ${shortCode}`)
    }
  } finally {
    controller.dispose()
  }
})

it('mounts the empty message only in the empty games list', async () => {
  localStorage.removeItem(storageKey)

  const { container, controller } = mountHosted({ language: 'en' })

  const emptyMessage = (): ReturnType<typeof emptyLibrary> =>
    emptyLibrary(container)

  expect(emptyMessage()).toBeNull()

  controller.activate(
    required(buttonByText(container, 'My games'), 'game control'),
  )

  const emptyText = required(emptyMessage(), 'empty library')

  expect(emptyText.textContent).toBe('No games saved on this device.')

  const emptyVisibility = required(emptyMessage(), 'empty library')

  expect(emptyVisibility.hidden).toBe(false)

  await flushAsync()

  expect(controller.back()).toBe(true)
  expect(emptyMessage()).toBeNull()

  controller.dispose()
})

it('renders an empty list after the final saved access expires', async () => {
  localStorage.setItem(storageKey, JSON.stringify([savedGames[0]]))

  const pendingPreview = Promise.withResolvers()

  vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(pendingPreview.promise))

  const { container, controller } = mountHosted({ language: 'fr' })

  controller.activate(
    required(buttonByText(container, 'Mes parties (1)'), 'game control'),
  )

  const heading = screen.getByRole('heading', { name: 'Mes parties' })

  expect(savedGameButton(container, matchId)).not.toBeNull()
  expect(emptyLibrary(container)).toBeNull()
  expect(document.activeElement).toBe(heading)

  pendingPreview.resolve(jsonResponse({}, 401))
  await flushAsync()

  expect(savedGameButton(container, matchId)).toBeNull()

  const emptyFrench = required(emptyLibrary(container), 'empty library')

  expect(emptyFrench.textContent).toBe(
    'Aucune partie mémorisée sur cet appareil.',
  )
  expect(document.activeElement).toBe(heading)

  const storedGames4 = required(localStorage.getItem(storageKey), 'saved games')

  expect(JSON.parse(storedGames4)).toEqual([])

  controller.dispose()
})

it('explains an expired resume in French while keeping the other saved game', async () => {
  const { runtime } = createMockRuntime()

  window.Module = runtime

  const fetchMatch = vi.fn((url: string | URL, options: HostedRequest) => {
    const query = new URL(url).searchParams

    if (options.method === 'POST' || query.has('alerts')) {
      return Promise.resolve(jsonResponse({}))
    }

    if (options.headers.Authorization === `Bearer ${secondCode}`) {
      return Promise.resolve(
        jsonResponse({
          matchId: secondMatchId,
          players: 2,
          connectedPlayers: 1,
        }),
      )
    }

    if (query.has('preview')) {
      return Promise.resolve(
        jsonResponse({ matchId, players: 2, connectedPlayers: 1 }),
      )
    }

    return Promise.resolve(jsonResponse({}, 401))
  })

  vi.stubGlobal('fetch', fetchMatch)

  const { container, controller, onJoining } = mountHosted({
    language: 'fr',
    requested: matchId,
  })

  try {
    await flushAsync()

    const resume = required(
      buttonByText(container, 'Reprendre la partie'),
      'game control',
    )

    expect(resume.disabled).toBe(false)
    expect(controller.activate(resume)).toBe(true)

    await flushAsync()

    expect(container.textContent).toContain(
      'Cet accès a expiré. Saisis le code de ta place.',
    )
    expect(savedGameButton(container, matchId)).toBeNull()
    expect(savedGameButton(container, secondMatchId)).not.toBeNull()

    const storedGames5 = required(
      localStorage.getItem(storageKey),
      'saved games',
    )

    expect(JSON.parse(storedGames5)).toEqual([savedGames[1]])
    expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()
  } finally {
    controller.dispose()
    delete window.Module
  }
})
