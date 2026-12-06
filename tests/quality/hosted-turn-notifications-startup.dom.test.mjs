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
} from './hosted-turn-notifications-fixtures.mjs'

let mounted

beforeEach(() => {
  vi.useFakeTimers()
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

function beginPendingJoin() {
  const requests = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, options) => {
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
  controller.activate(buttonByText(container, 'Rejoindre avec un code'))
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = shortCode
  input.dispatchEvent(new Event('input'))
  const join = container.querySelector('[data-hosted-play]')
  controller.activate(join)
  return { container, controller, join, requests, runtime }
}

it('uses the loopback relay socket for a locally hosted match', async () => {
  const endpoint = 'http://127.0.0.1:8780/relay'
  const saved = { matchId, endpoint, token: shortCode, name: 'Local match' }
  localStorage.setItem(storageKey, JSON.stringify(saved))
  const fetchMatch = vi.fn((url) => {
    expect(new URL(url).origin).toBe(new URL(endpoint).origin)
    return Promise.resolve(
      jsonResponse({ matchId, playable: true, alertsEnabled: false }),
    )
  })
  vi.stubGlobal('fetch', fetchMatch)
  let destination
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
    buttonByText(mounted.container, 'Reprendre la partie'),
  )
  await flushAsync()
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(destination.origin).toBe('ws://127.0.0.1:8780')
  expect(destination.pathname).toBe(`/hosted/game/${matchId}`)
  expect(runtime.websocket.url).toBe('ws://default')
  expect(mounted.onJoining).toHaveBeenCalledOnce()
})

it('ends a French startup wait at the deadline without opening a native connection', async () => {
  const { container, join, requests, runtime } = beginPendingJoin()
  const loader = container.querySelector('.hosted-match-loading')
  await flushAsync(89000)
  expect(container.querySelector('.hosted-match-loading')).toBe(loader)
  expect(loader.textContent).toBe('Démarrage de la partie dédiée…')
  expect(join.disabled).toBe(true)
  expect(requests.length).toBeGreaterThan(1)
  expect(requests.every(({ result }) => result === null)).toBe(true)

  await flushAsync(2000)
  expect(container.textContent).toContain(
    'Le serveur met trop de temps à démarrer la partie.',
  )
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  expect(join.disabled).toBe(false)
  expect(new Set(requests.map(({ attempt }) => attempt)).size).toBe(1)
  expect(requests.at(-1).result).toBe('server-timeout')
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('stops readiness polling when the hosted screen closes', async () => {
  const { container, controller, requests, runtime } = beginPendingJoin()
  await flushAsync()
  expect(requests).toHaveLength(1)
  expect(controller.back()).toBe(true)
  controller.dispose()
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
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
  expect(
    container.querySelector('[aria-controls="hosted-create-panel"]'),
  ).toBeNull()
  expect(container.querySelector('#hosted-create-panel')).toBeNull()
  controller.activate(buttonByText(container, 'Join with a code'))
  controller.activate(container.querySelector('[data-code-kind="personal"]'))
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = legacyCode
  input.dispatchEvent(new Event('input'))
  const join = container.querySelector('[data-hosted-play]')
  expect(controller.activate(join)).toBe(true)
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
  controller.activate(buttonByText(container, 'Join with a code'))
  controller.activate(container.querySelector('[data-code-kind="personal"]'))
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = legacyCode
  input.dispatchEvent(new Event('input'))
  controller.activate(container.querySelector('[data-hosted-play]'))
  await flushAsync()
  expect(container.querySelector('.hosted-match-loading').textContent).toBe(
    'Retrying the connection…',
  )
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
  controller.activate(buttonByText(container, 'Rejoindre avec un code'))
  controller.activate(container.querySelector('[data-code-kind="personal"]'))
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = legacyCode
  input.dispatchEvent(new Event('input'))
  const join = container.querySelector('[data-hosted-play]')
  controller.activate(join)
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
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  expect(onJoining).not.toHaveBeenCalled()
  expect(localStorage.getItem(storageKey)).toBeNull()
})

it('retries an older personal code through the hosted pool and reports a terminal readiness refusal', async () => {
  const readiness = []
  const reports = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, options) => {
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
  controller.activate(buttonByText(container, 'Rejoindre avec un code'))
  controller.activate(container.querySelector('[data-code-kind="personal"]'))
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = legacyCode
  input.dispatchEvent(new Event('input'))
  const join = container.querySelector('[data-hosted-play]')

  expect(controller.activate(join)).toBe(true)
  await flushAsync()
  expect(join.disabled).toBe(true)
  expect(container.querySelector('.hosted-match-loading').textContent).toBe(
    'Démarrage de la partie dédiée…',
  )
  await flushAsync(1500)
  expect(readiness[0].href).toBe(defaultEndpoint)
  expect(readiness[1].origin).toBe(new URL(defaultPool).origin)
  expect(readiness[1].href).toBe(readiness[2].href)
  expect(reports).toEqual(['request-error'])
  expect(container.textContent).toContain('Partie indisponible.')
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  expect(join.disabled).toBe(false)
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()
})
