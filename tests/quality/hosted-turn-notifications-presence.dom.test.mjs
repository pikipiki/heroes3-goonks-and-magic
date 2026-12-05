import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { disposeMaterialRoot } from '../../src/ui/runtime.mjs'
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
} from './hosted-turn-notifications-fixtures.mjs'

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
  vi.useFakeTimers()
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

  expect(controller.activate(buttonByText(container, 'My games (2)'))).toBe(
    true,
  )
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
  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual(savedGames)
  controller.dispose()
})

it('forgets only the expired game from the saved games list', async () => {
  const fetchPreview = vi.fn((url, options) => {
    expect(url).toBe(`${defaultPool}?preview=1`)
    return Promise.resolve(
      options.headers.Authorization === `Bearer ${shortCode}`
        ? jsonResponse({ matchId, players: 2, connectedPlayers: 1 })
        : jsonResponse({}, 401),
    )
  })
  vi.stubGlobal('fetch', fetchPreview)
  const { container, controller } = mountHosted({ language: 'en' })

  controller.activate(buttonByText(container, 'My games (2)'))
  await flushAsync()

  const remaining = container.querySelector(`[data-saved-id="${matchId}"]`)
  expect(remaining.textContent).toContain('1/2 players connected')
  expect(
    container.querySelector(`[data-saved-id="${secondMatchId}"]`),
  ).toBeNull()
  expect(fetchPreview).toHaveBeenCalledTimes(2)
  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([savedGames[0]])
  controller.dispose()
})

it('marks presence unverified after a network failure and restores it on the next poll', async () => {
  localStorage.setItem(storageKey, JSON.stringify([savedGames[0]]))
  const preview = (connectedPlayers) =>
    jsonResponse({ matchId, players: 2, connectedPlayers })
  const fetchPreview = vi
    .fn()
    .mockResolvedValueOnce(preview(1))
    .mockRejectedValueOnce(new TypeError('Network unavailable'))
    .mockResolvedValueOnce(preview(2))
  vi.stubGlobal('fetch', fetchPreview)
  const { container, controller } = mountHosted({ language: 'en' })
  const game = () => container.querySelector(`[data-saved-id="${matchId}"]`)

  try {
    controller.activate(buttonByText(container, 'My games (1)'))
    await flushAsync()
    expect(game().textContent).toContain('1/2 players connected')

    await flushAsync(15000)
    expect(game().textContent).toContain('Presence unverified')
    expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([
      savedGames[0],
    ])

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
  const emptyMessage = () => container.querySelector('[data-library-empty]')

  expect(emptyMessage()).toBeNull()
  controller.activate(buttonByText(container, 'My games'))
  expect(emptyMessage().textContent).toBe('No games saved on this device.')
  expect(emptyMessage().hidden).toBe(false)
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

  controller.activate(buttonByText(container, 'Mes parties (1)'))
  const heading = container.querySelector('.hosted-game-library h3')
  expect(container.querySelector(`[data-saved-id="${matchId}"]`)).not.toBeNull()
  expect(container.querySelector('[data-library-empty]')).toBeNull()
  expect(document.activeElement).toBe(heading)

  pendingPreview.resolve(jsonResponse({}, 401))
  await flushAsync()

  expect(container.querySelector(`[data-saved-id="${matchId}"]`)).toBeNull()
  expect(container.querySelector('[data-library-empty]').textContent).toBe(
    'Aucune partie mémorisée sur cet appareil.',
  )
  expect(document.activeElement).toBe(heading)
  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([])
  controller.dispose()
})

it('explains an expired resume in French while keeping the other saved game', async () => {
  const { runtime } = createMockRuntime()
  window.Module = runtime
  const fetchMatch = vi.fn((url, options) => {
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
    const resume = buttonByText(container, 'Reprendre la partie')
    expect(resume.disabled).toBe(false)
    expect(controller.activate(resume)).toBe(true)
    await flushAsync()

    expect(container.textContent).toContain(
      'Cet accès a expiré. Saisis le code de ta place.',
    )
    expect(container.querySelector(`[data-saved-id="${matchId}"]`)).toBeNull()
    expect(
      container.querySelector(`[data-saved-id="${secondMatchId}"]`),
    ).not.toBeNull()
    expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([
      savedGames[1],
    ])
    expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()
  } finally {
    controller.dispose()
    delete window.Module
  }
})
