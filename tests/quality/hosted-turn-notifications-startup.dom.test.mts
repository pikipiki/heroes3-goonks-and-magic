import { required as need } from '../../src/browser/required-value.mts'

declare const window: { Module?: unknown; goonkGameMenuState?: unknown }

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
  legacyCode,
  matchId,
  mountHosted,
  shortCode,
  storageKey,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'
import {
  enterCode,
  joinControl,
  loadingNotice,
  personalCode,
  submitHostedCode,
} from './hosted-player-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

import type * as Hosted from './hosted-turn-notifications-fixtures.types.mts'

let mounted: Hosted.DefaultHostedFixture | undefined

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

async function beginPendingJoin(): Promise<Hosted.PendingJoin> {
  const requests: Hosted.PendingJoin['requests'] = []

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL, options: Hosted.HostedRequest) => {
      const request = new URL(url)

      expect(request.origin).toBe(new URL(defaultPool).origin)

      const attempt = request.searchParams.get('attempt')
      const result = request.searchParams.get('result')

      requests.push({ attempt, result })

      if (options.method === 'POST') return jsonResponse({})

      return jsonResponse({ poolStatus: 'starting' })
    }),
  )

  const { runtime } = createMockRuntime()

  window.Module = runtime
  mounted = mountHosted({ language: 'fr' })

  const { controller, container } = mounted

  controller.activate(
    need(buttonByText(container, 'Rejoindre avec un code'), 'join'),
  )

  expect(loadingNotice(container)).toBeNull()

  await enterCode(container, shortCode)

  const join = joinControl(container)

  await submitHostedCode(container)

  return { container, controller, join, requests, runtime }
}

it('uses the loopback relay socket for a locally hosted match', async () => {
  const endpoint = 'http://127.0.0.1:8780/relay'
  const saved = { matchId, endpoint, token: shortCode, name: 'Local match' }

  localStorage.setItem(storageKey, JSON.stringify(saved))

  const fetchMatch = vi.fn((url: string | URL) => {
    expect(new URL(url).origin).toBe(new URL(endpoint).origin)

    return Promise.resolve(
      jsonResponse({ matchId, playable: true, alertsEnabled: false }),
    )
  })

  vi.stubGlobal('fetch', fetchMatch)

  let destination: URL | undefined
  const { runtime } = createMockRuntime((listeners) => {
    destination = new URL(runtime.websocket.url)
    listeners.open?.()
    dispatchEngineState({ sessionState: 6, onlineGame: true })
  })

  window.Module = runtime
  mounted = mountHosted({
    endpoint,
    poolEndpoint: endpoint,
    requested: matchId,
  })
  await flushAsync()
  mounted.controller.activate(
    need(buttonByText(mounted.container, 'Reprendre la partie'), 'resume'),
  )
  await flushAsync()

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()

  if (destination === undefined) {
    throw new Error('Missing socket destination')
  }

  expect(destination.origin).toBe('ws://127.0.0.1:8780')
  expect(destination.pathname).toBe(`/hosted/game/${matchId}`)
  expect(runtime.websocket.url).toBe('ws://default')
  expect(mounted.onJoining).toHaveBeenCalledOnce()
})

it('ends a French startup wait at the deadline without opening a native connection', async () => {
  const { container, join, requests, runtime } = await beginPendingJoin()
  const loader = need(loadingNotice(container), 'loading notice')

  await flushAsync(89000)

  expect(loadingNotice(container)).toBe(loader)
  expect(loader.textContent).toBe('Démarrage de la partie dédiée…')
  expect(join.disabled).toBe(true)
  expect(requests.length).toBeGreaterThan(1)
  expect(requests.every(({ result }) => result === null)).toBe(true)

  await flushAsync(2000)

  expect(container.textContent).toContain(
    'Le serveur met trop de temps à démarrer la partie.',
  )
  expect(loadingNotice(container)).toBeNull()
  expect(join.disabled).toBe(false)
  expect(new Set(requests.map(({ attempt }) => attempt)).size).toBe(1)

  const finalRequest = need(requests.at(-1), 'final request')

  expect(finalRequest.result).toBe('server-timeout')
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('stops readiness polling when the hosted screen closes', async () => {
  const { container, controller, requests, runtime } = await beginPendingJoin()

  await flushAsync()

  expect(requests).toHaveLength(1)
  expect(controller.back()).toBe(true)

  controller.dispose()

  expect(loadingNotice(container)).toBeNull()

  container.remove()

  await flushAsync(5000)

  expect(requests.filter(({ result }) => result === null)).toHaveLength(1)
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('ignores a playable match response after the player closes the join panel', async () => {
  const { promise: readiness, resolve: deliverReadiness } =
    Promise.withResolvers()
  const fetchMock = vi.fn(() => readiness)

  vi.stubGlobal('fetch', fetchMock)

  const { runtime } = createMockRuntime()

  window.Module = runtime
  mounted = mountHosted({ language: 'en', poolEndpoint: '' })

  const { container, controller, onJoining } = mounted

  expect(buttonByText(container, 'Create new game')).toBeUndefined()
  expect(buttonByText(container, 'Create match and get code')).toBeUndefined()

  controller.activate(need(buttonByText(container, 'Join with a code'), 'join'))
  await playerControls(container).user.click(personalCode(container))
  await enterCode(container, legacyCode)

  await submitHostedCode(container)

  await flushAsync()

  expect(fetchMock).toHaveBeenCalledOnce()

  controller.dispose()
  container.remove()
  deliverReadiness(jsonResponse({ matchId, playable: true, name: 'Late game' }))
  await flushAsync()

  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('abandons a native reconnect when the player leaves during its first retry', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(
      jsonResponse({ matchId, playable: true, name: 'Retry game' }),
    )

  vi.stubGlobal('fetch', fetchMock)

  const { runtime } = createMockRuntime((listeners) => listeners.close?.())

  window.Module = runtime
  dispatchEngineState({ sessionState: 0 })
  mounted = mountHosted({ language: 'en', poolEndpoint: '' })

  const { container, controller, onJoining } = mounted

  controller.activate(need(buttonByText(container, 'Join with a code'), 'join'))
  await playerControls(container).user.click(personalCode(container))
  await enterCode(container, legacyCode)
  await submitHostedCode(container)
  await flushAsync()

  const retryNotice = need(loadingNotice(container), 'progress')

  expect(retryNotice.textContent).toBe('Retrying the connection…')
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()

  controller.dispose()
  container.remove()
  await flushAsync(1000)

  expect(fetchMock).toHaveBeenCalledOnce()
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(onJoining).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('reports a French native connection failure after the engine has time to disconnect', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        jsonResponse({ matchId, playable: true, name: 'Retry game' }),
      ),
  )

  let attempts = 0
  const { runtime } = createMockRuntime((listeners) => {
    attempts += 1
    dispatchEngineState({ sessionState: attempts === 1 ? 0 : 2 })
    listeners.error?.()
  })

  window.Module = runtime
  mounted = mountHosted({ language: 'fr', poolEndpoint: '' })

  const { container, controller, onJoining } = mounted

  controller.activate(
    need(buttonByText(container, 'Rejoindre avec un code'), 'join'),
  )
  await playerControls(container).user.click(personalCode(container))
  await enterCode(container, legacyCode)

  const join = joinControl(container)

  await submitHostedCode(container)
  await flushAsync(300)

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledTimes(2)
  expect(join.disabled).toBe(true)
  expect(container.textContent).not.toContain(
    'La connexion à la partie a été interrompue',
  )

  dispatchEngineState({ sessionState: 0 })
  await flushAsync(1000)

  expect(container.textContent).toContain(
    'La connexion à la partie a été interrompue. Réessaie.',
  )
  expect(join.disabled).toBe(false)
  expect(loadingNotice(container)).toBeNull()
  expect(onJoining).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('retries an older personal code through the hosted pool and reports a terminal readiness refusal', async () => {
  const readiness: URL[] = []
  const reports: (string | null)[] = []

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL, options: Hosted.HostedRequest) => {
      expect(options.headers.Authorization).toBe(`Bearer ${legacyCode}`)

      const request = new URL(url)

      if (options.method === 'POST') {
        reports.push(request.searchParams.get('result'))

        return jsonResponse({})
      }

      readiness.push(request)

      if (request.origin === new URL(defaultEndpoint).origin) {
        return jsonResponse({}, 401)
      }

      return readiness.length === 2
        ? jsonResponse({ poolStatus: 'starting' })
        : jsonResponse({}, 400)
    }),
  )

  const { runtime } = createMockRuntime()

  window.Module = runtime
  mounted = mountHosted({ language: 'fr' })

  const { container, controller, onJoining } = mounted

  controller.activate(
    need(buttonByText(container, 'Rejoindre avec un code'), 'join'),
  )
  await playerControls(container).user.click(personalCode(container))
  await enterCode(container, legacyCode)

  const join = joinControl(container)

  await submitHostedCode(container)

  await flushAsync()

  expect(join.disabled).toBe(true)

  const startupNotice = need(loadingNotice(container), 'progress')

  expect(startupNotice.textContent).toBe('Démarrage de la partie dédiée…')

  await flushAsync(1500)

  if (readiness[0] === undefined) {
    throw new Error('Missing readiness request')
  }

  if (readiness[1] === undefined) {
    throw new Error('Missing readiness request')
  }

  if (readiness[2] === undefined) {
    throw new Error('Missing readiness request')
  }

  expect(readiness[0].href).toBe(defaultEndpoint)
  expect(readiness[1].origin).toBe(new URL(defaultPool).origin)
  expect(readiness[1].href).toBe(readiness[2].href)
  expect(reports).toEqual(['request-error'])
  expect(container.textContent).toContain('Partie indisponible.')
  expect(loadingNotice(container)).toBeNull()
  expect(join.disabled).toBe(false)
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()
})
