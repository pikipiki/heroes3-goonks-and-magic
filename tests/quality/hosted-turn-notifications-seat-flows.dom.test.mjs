import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultPool,
  dispatchEngineState,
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
} from './hosted-turn-notifications-fixtures.mjs'
import {
  enterCode,
  joinControl,
  savedGameButton,
} from './hosted-player-fixtures.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mjs'

beforeEach(() => {
  simulateClock()
  localStorage.clear()
  sessionStorage.clear()
  installDomStubs()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  delete window.Module
  delete window.goonkGameMenuState
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const duelCatalogue = {
  scenarios: [
    {
      id: 'duel',
      name: 'Duel',
      width: 36,
      castles: [[], []],
      seats: [
        { color: 0, human: true, computer: true },
        { color: 1, human: true, computer: true },
      ],
    },
  ],
  turnMinutes: [0],
}

it('remembers a newly created game and launches it with the saved host seat', async () => {
  const fetchMatch = vi.fn((url, options = {}) => {
    if (String(url).includes('/hosted/matches')) {
      if (options.method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            { matchId, hostToken: shortCode, roomCode: 'ABCD' },
            201,
          ),
        )
      }

      return Promise.resolve(jsonResponse(duelCatalogue))
    }

    if (options.method === 'POST') return Promise.resolve(jsonResponse({}))

    return Promise.resolve(
      jsonResponse({ matchId, name: 'Duel', players: 2, playable: true }),
    )
  })

  vi.stubGlobal('fetch', fetchMatch)

  const { runtime } = createMockRuntime((listeners) => {
    listeners.open?.()
    dispatchEngineState({ sessionState: 6, onlineGame: true })
  })

  window.Module = runtime

  const view = mountHosted({ language: 'en' })

  view.controller.activate(buttonByText(view.container, 'Create new game'))
  await flushAsync()
  view.controller.activate(
    buttonByText(view.container, 'Create match and get code'),
  )
  await flushAsync()

  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([
    {
      matchId,
      endpoint: defaultPool,
      token: shortCode,
      name: 'Duel',
      players: 2,
    },
  ])
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()

  view.controller.activate(buttonByText(view.container, 'Launch game'))
  await flushAsync()

  expect(
    fetchMatch.mock.calls.filter(
      ([url, options]) =>
        options.method !== 'POST' && String(url).includes('?attempt='),
    ),
  ).toEqual([
    [
      expect.stringContaining(defaultPool),
      expect.objectContaining({
        headers: { Authorization: `Bearer ${shortCode}` },
      }),
    ],
  ])
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(view.onJoining).toHaveBeenCalledOnce()

  view.controller.dispose()
})

it('records a late match creation while the saved game view is open', async () => {
  const savedGame = {
    endpoint: defaultPool,
    matchId: secondMatchId,
    token: legacyCode,
    name: 'Existing game',
    players: 2,
  }

  localStorage.setItem(storageKey, JSON.stringify([savedGame]))

  const creation = Promise.withResolvers()
  const fetchMatch = vi.fn((url, options = {}) => {
    const target = new URL(url)

    if (target.pathname === '/hosted/matches') {
      if (options.method === 'POST') return creation.promise

      return Promise.resolve(jsonResponse(duelCatalogue))
    }

    const knownMatch = options.headers.Authorization === `Bearer ${legacyCode}`

    return Promise.resolve(
      jsonResponse({
        matchId: knownMatch ? secondMatchId : matchId,
        alertsEnabled: false,
        players: 2,
        connectedPlayers: 0,
      }),
    )
  })

  vi.stubGlobal('fetch', fetchMatch)

  const { container, controller, onJoining } = mountHosted({ language: 'en' })

  try {
    controller.activate(buttonByText(container, 'Create new game'))
    await flushAsync()
    controller.activate(buttonByText(container, 'Create match and get code'))
    await flushAsync()

    expect(fetchMatch).toHaveBeenCalledWith(
      new URL('/hosted/matches', defaultPool),
      expect.objectContaining({ method: 'POST' }),
    )
    expect(controller.back()).toBe(true)

    controller.activate(buttonByText(container, 'My games (1)'))
    controller.activate(savedGameButton(container, secondMatchId))
    await flushAsync()

    expect(screen.getByRole('button', { name: 'Resume match' })).toBeTruthy()

    creation.resolve(
      jsonResponse({ matchId, hostToken: shortCode, roomCode: 'ABCD' }, 201),
    )
    await flushAsync()

    expect(screen.getByRole('button', { name: 'Resume match' })).toBeTruthy()
    expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([
      {
        endpoint: defaultPool,
        matchId,
        token: shortCode,
        name: 'Duel',
        players: 2,
      },
      savedGame,
    ])
    expect(fetchMatch).toHaveBeenCalledWith(
      `${defaultPool}?alerts=1`,
      expect.objectContaining({
        headers: { Authorization: `Bearer ${shortCode}` },
      }),
    )
    expect(onJoining).not.toHaveBeenCalled()
  } finally {
    controller.dispose()
  }
})

it('claims an invitation before requesting match readiness with the assigned seat', async () => {
  const seatRequests = []
  const claimIds = []

  vi.stubGlobal(
    'fetch',
    vi.fn((url, options = {}) => {
      const target = new URL(url)

      if (target.pathname === '/hosted/matches/claim') {
        const request = JSON.parse(options.body)

        expect(request).toMatchObject({
          code: 'ABCD',
          claimId: expect.any(String),
        })

        claimIds.push(request.claimId)
        seatRequests.push('claim')

        if (claimIds.length === 1) return Promise.resolve(jsonResponse({}, 503))

        return Promise.resolve(
          jsonResponse({ matchId, token: shortCode, name: 'Duel', players: 2 }),
        )
      }

      if (target.searchParams.has('result'))
        return Promise.resolve(jsonResponse({}))

      expect(options.headers.Authorization).toBe(`Bearer ${shortCode}`)

      seatRequests.push('readiness')

      return Promise.resolve(
        jsonResponse({ matchId, name: 'Duel', players: 2, playable: true }),
      )
    }),
  )

  const { runtime } = createMockRuntime((listeners) => {
    listeners.open?.()
    dispatchEngineState({ sessionState: 6, onlineGame: true })
  })

  window.Module = runtime

  const limits = controlNetworkLimits()
  const view = mountHosted({ language: 'en' })

  view.controller.activate(buttonByText(view.container, 'Join with a code'))
  await enterCode(view.container, 'abcd')
  view.controller.activate(joinControl(view.container))
  await flushAsync()

  expect(view.container.textContent).toContain(
    'Waiting for the dedicated server…',
  )
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()

  await reachLimit(limits, 750)
  await flushAsync()

  expect(seatRequests).toEqual(['claim', 'claim', 'readiness'])
  expect(new Set(claimIds).size).toBe(1)
  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([
    {
      matchId,
      endpoint: defaultPool,
      token: shortCode,
      name: 'Duel',
      players: 2,
    },
  ])
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(view.onJoining).toHaveBeenCalledOnce()

  view.controller.dispose()
})

it.each([
  [
    'unauthorized response',
    (presence) => presence.resolve(jsonResponse({}, 401)),
  ],
  [
    'network error',
    (presence) => presence.reject(new TypeError('Network unavailable')),
  ],
])(
  'keeps a saved seat after a disposed panel receives a late %s',
  async (_label, complete) => {
    const savedSeat = {
      endpoint: defaultPool,
      matchId,
      token: shortCode,
      name: 'Duel',
      players: 2,
    }

    localStorage.setItem(storageKey, JSON.stringify([savedSeat]))

    const presence = Promise.withResolvers()
    const fetchMatch = vi.fn((url) => {
      const request = new URL(url)

      if (request.searchParams.get('preview') === '1') return presence.promise

      if (request.searchParams.get('alerts') === '1') {
        return Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
      }

      return Promise.reject(
        new Error('Unexpected request in the saved-seat test'),
      )
    })

    vi.stubGlobal('fetch', fetchMatch)

    const view = mountHosted({ language: 'en', requested: matchId })

    await flushAsync()

    expect(view.container.textContent).toContain('Presence unverified')

    const [[, presenceRequest]] = fetchMatch.mock.calls.filter(([url]) =>
      String(url).endsWith('?preview=1'),
    )

    expect(presenceRequest.signal.aborted).toBe(false)

    view.controller.dispose()

    expect(presenceRequest.signal.aborted).toBe(true)

    complete(presence)
    await flushAsync(15000)

    expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([savedSeat])
    expect(fetchMatch).toHaveBeenCalledTimes(2)
  },
)
