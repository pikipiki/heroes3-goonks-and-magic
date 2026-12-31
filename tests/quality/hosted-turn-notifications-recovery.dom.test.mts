import { required as need } from '../../src/browser/required-value.mts'
import { requireFixture } from './node-fixture.mts'

declare const window: { Module?: unknown; goonkGameMenuState?: unknown }

import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultEndpoint,
  defaultPool,
  dispatchEngineState,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  shortCode,
  storageKey,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'
import {
  codeField,
  enterCode,
  joinControl,
  savedGameButton,
  submitHostedCode,
} from './hosted-player-fixtures.mts'

import type {
  DefaultHostedFixture,
  CreationRequest,
} from './hosted-turn-notifications-fixtures.types.mts'

let mounted: DefaultHostedFixture | undefined

beforeEach(() => {
  simulateClock()
  localStorage.clear()
  sessionStorage.clear()
  installDomStubs()
})

afterEach(() => {
  mounted?.controller.dispose()
  mounted = undefined
  delete window.Module
  delete window.goonkGameMenuState
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('allows retrying when the native join export is ready before the socket bridge', async () => {
  const fetchMatch = vi.fn(
    async (
      _url: string | URL,
      options: {
        method: string
        body: string
        headers: Record<string, string>
      },
    ) => {
      expect(options.headers.Authorization).toBe(`Bearer ${shortCode}`)

      return jsonResponse({ matchId, playable: true, name: 'Pending bridge' })
    },
  )

  vi.stubGlobal('fetch', fetchMatch)

  const { runtime } = createMockRuntime((listeners) => {
    listeners.open?.()
    dispatchEngineState({ sessionState: 6, onlineGame: true })
  })

  window.Module = { _vcmiJoinHostedMatch: runtime._vcmiJoinHostedMatch }
  dispatchEngineState({ sessionState: 0 })
  mounted = mountHosted({ language: 'en', poolEndpoint: '' })

  const { container, controller, onJoining } = mounted

  controller.activate(need(buttonByText(container, 'Join with a code'), 'play'))
  await enterCode(container, shortCode)

  const join = joinControl(container)

  await submitHostedCode(container)
  await flushAsync(300)

  expect(container.textContent).toContain(
    'The game connection was interrupted. Try again.',
  )
  expect(join.disabled).toBe(false)
  expect(codeField(container).value).toBe(shortCode)
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()

  window.Module = runtime
  await submitHostedCode(container)
  await flushAsync()

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(onJoining).toHaveBeenCalledOnce()
  expect(codeField(container).value).toBe('')
})

it('keeps the saved list open when another tab removes the selected seat', async () => {
  const saved = {
    endpoint: defaultEndpoint,
    matchId,
    token: shortCode,
    name: 'Erathia',
  }

  localStorage.setItem(storageKey, JSON.stringify(saved))

  const fetchMatch = vi.fn(async () => jsonResponse({ matchId }))

  vi.stubGlobal('fetch', fetchMatch)

  const { container, controller, onJoining } = mountHosted({ language: 'en' })

  try {
    const activated = controller.activate(
      need(buttonByText(container, 'My games (1)'), 'games control'),
    )

    expect(activated).toBe(true)

    await flushAsync()

    const staleSeat = need(savedGameButton(container, matchId), 'play')

    expect(staleSeat.textContent).toContain('Erathia')

    localStorage.removeItem(storageKey)
    fetchMatch.mockClear()

    expect(controller.activate(staleSeat)).toBe(true)

    await flushAsync()

    expect(screen.getByRole('heading', { name: 'My games' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Resume match' })).toBeNull()
    expect(fetchMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()
  } finally {
    controller.dispose()
  }
})

it('ignores a queued resume action after the saved seat expires', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({ endpoint: defaultPool, matchId, token: shortCode }),
  )

  const presence = Promise.withResolvers()
  const fetchMatch = vi.fn(async (url: string | URL) =>
    new URL(url).searchParams.has('preview')
      ? presence.promise
      : jsonResponse({ matchId, alertsEnabled: false }),
  )

  vi.stubGlobal('fetch', fetchMatch)

  const { runtime } = createMockRuntime()

  window.Module = runtime
  mounted = mountHosted({ language: 'en', requested: matchId })

  const { container, controller, onJoining } = mounted

  await flushAsync()

  const resume = need(buttonByText(container, 'Resume match'), 'play')

  expect(resume.isConnected).toBe(true)
  expect(resume.disabled).toBe(false)

  presence.resolve(jsonResponse({}, 401))
  await flushAsync()

  expect(resume.isConnected).toBe(false)
  expect(container.textContent).toContain('No games saved on this device.')

  fetchMatch.mockClear()

  expect(controller.activate(resume)).toBe(true)

  await flushAsync()

  expect(fetchMatch).not.toHaveBeenCalled()
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()
})

it('refuses to launch when creation returns an invalid personal code', async () => {
  const catalogue = {
    scenarios: [{ id: 'duel', name: 'Duel', width: 36, castles: [[], []] }],
    turnMinutes: [0],
  }
  const created = { matchId, hostToken: 'ABCD', roomCode: 'DUEL' }
  const fetchMatch = vi
    .fn()
    .mockResolvedValueOnce(jsonResponse(catalogue))
    .mockResolvedValueOnce(jsonResponse(created, 201))
  const { runtime } = createMockRuntime()

  vi.stubGlobal('fetch', fetchMatch)
  window.Module = runtime
  mounted = mountHosted({ language: 'en' })

  const { controller, onJoining } = mounted

  controller.activate(screen.getByRole('button', { name: 'Create new game' }))
  await flushAsync()
  controller.activate(
    screen.getByRole('button', { name: 'Create match and get code' }),
  )
  await flushAsync()

  expect(fetchMatch).toHaveBeenCalledTimes(2)

  fetchMatch.mockClear()
  controller.activate(screen.getByRole('button', { name: 'Launch game' }))
  await flushAsync()

  expect(
    screen.getByText('Enter the four-letter invitation code.'),
  ).toBeTruthy()
  expect(fetchMatch).not.toHaveBeenCalled()
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()
})

it('retains a newly created game when the engine is still starting', async () => {
  const fetchMatch = vi.fn(
    async (url: string | URL, options: CreationRequest = {}) => {
      const request = new URL(url)

      if (request.pathname === '/hosted/matches') {
        if (options.method === 'POST') {
          const payload = requireFixture(
            JSON.parse(options.body),
            'hostedCreation',
          )

          expect(payload.scenario).toBe('duel')

          return jsonResponse({
            matchId,
            hostToken: shortCode,
            roomCode: 'DUEL',
          })
        }

        return jsonResponse({
          scenarios: [
            {
              id: 'duel',
              name: 'Duel',
              castles: [[{ id: 0, name: 'Castle' }], []],
              seats: [
                { color: 0, human: true, computer: true },
                { color: 1, human: true, computer: true },
              ],
            },
          ],
        })
      }

      expect(request.pathname).toBe('/hosted/turn')

      const turnHeaders = need(options.headers, 'headers')

      expect(turnHeaders.Authorization).toBe(`Bearer ${shortCode}`)

      return jsonResponse({ matchId, playable: true, name: 'Duel' })
    },
  )

  vi.stubGlobal('fetch', fetchMatch)
  mounted = mountHosted({ language: 'en' })

  const { container, controller, onJoining } = mounted

  controller.activate(need(buttonByText(container, 'Create new game'), 'play'))
  await flushAsync()
  controller.activate(
    need(buttonByText(container, 'Create match and get code'), 'play'),
  )
  await flushAsync()

  const launch = need(buttonByText(container, 'Launch game'), 'play')

  expect(launch.disabled).toBe(false)

  fetchMatch.mockClear()

  controller.activate(launch)
  await flushAsync()

  expect(container.textContent).toContain(
    'The game is still loading. Try again in a moment.',
  )
  expect(launch.disabled).toBe(false)
  expect(fetchMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()

  const stored = localStorage.getItem(storageKey)

  if (stored === null) {
    throw new Error('Missing saved games')
  }

  const createdGames = requireFixture(JSON.parse(stored), 'hostedGames')

  expect(createdGames[0].matchId).toBe(matchId)

  const { runtime } = createMockRuntime((listeners) => {
    listeners.open?.()
    dispatchEngineState({ sessionState: 6, onlineGame: true })
  })

  window.Module = runtime
  controller.activate(launch)
  await flushAsync()

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(onJoining).toHaveBeenCalledOnce()
})
