import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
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

afterEach(() => {
  mounted?.controller.dispose()
  delete window.Module
  delete window.goonkGameMenuState
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localStorage.clear()
  sessionStorage.clear()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('keeps a confirmed hosted session when stale socket callbacks arrive', async () => {
  vi.useFakeTimers()
  installDomStubs()
  const endpoint = 'http://127.0.0.1:8780/relay'
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      matchId,
      endpoint,
      token: shortCode,
      name: 'Local match',
    }),
  )
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => jsonResponse({ matchId, playable: true })),
  )
  const { runtime, listeners } = createMockRuntime()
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

  const { open: lateSocketOpen, error: lateSocketError } = listeners
  listeners.open()
  dispatchEngineState({ mode: 'connecting' })
  expect(mounted.onJoining).not.toHaveBeenCalled()
  dispatchEngineState({ sessionState: 6, onlineGame: true })
  await flushAsync()
  expect(mounted.onJoining).toHaveBeenCalledOnce()
  expect(runtime.websocket.url).toBe('ws://default')
  expect(runtime.websocket.subprotocol).toBe('binary')

  runtime.websocket.url = 'ws://next-session'
  runtime.websocket.subprotocol = 'next-session'
  lateSocketOpen()
  lateSocketError()
  expect(mounted.container.querySelector('.hosted-match-loading')).toBeNull()
  await flushAsync(90_000)
  expect(runtime.websocket.url).toBe('ws://next-session')
  expect(runtime.websocket.subprotocol).toBe('next-session')
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(mounted.onJoining).toHaveBeenCalledOnce()
})

it.each(['ready', 'rejected'])(
  'ignores a %s hosted lookup after the menu is removed',
  async (result) => {
    vi.useFakeTimers()
    installDomStubs()
    const lookup = Promise.withResolvers()
    const request = vi.fn(() => lookup.promise)
    vi.stubGlobal('fetch', request)
    const { runtime } = createMockRuntime()
    window.Module = runtime
    mounted = mountHosted({ language: 'en' })
    const { container, controller, onJoining } = mounted
    controller.activate(buttonByText(container, 'Join with a code'))
    const input = container.querySelector('[data-hosted-seat-code]')
    input.value = legacyCode
    input.dispatchEvent(new Event('input'))
    controller.activate(container.querySelector('[data-hosted-play]'))
    await flushAsync()
    expect(request).toHaveBeenCalledOnce()
    expect(container.querySelector('.hosted-match-loading')).not.toBeNull()

    controller.dispose()
    container.remove()
    Element.prototype.scrollIntoView.mockClear()
    if (result === 'ready')
      lookup.resolve(jsonResponse({ matchId, playable: true }))
    else lookup.reject(new Error('Lost connection to the server'))
    await flushAsync()

    expect(container.querySelector('.hosted-match-loading')).toBeNull()
    expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()
    expect(request).toHaveBeenCalledOnce()
    expect(localStorage.getItem(storageKey)).toBeNull()
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  },
)

it('ignores a socket opening after the loading screen is disposed and cancels retry on disconnect', async () => {
  vi.useFakeTimers()
  installDomStubs()
  const fetchMatch = vi.fn(async () =>
    jsonResponse({ matchId, playable: true }),
  )
  vi.stubGlobal('fetch', fetchMatch)
  const { runtime, listeners } = createMockRuntime()
  window.Module = runtime
  mounted = mountHosted({ language: 'en' })
  const { container, controller, onJoining } = mounted
  controller.activate(buttonByText(container, 'Join with a code'))
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = legacyCode
  input.dispatchEvent(new Event('input'))
  controller.activate(container.querySelector('[data-hosted-play]'))
  await flushAsync()
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(
    container.querySelector('.hosted-match-loading').textContent,
  ).toContain('Connecting')

  controller.dispose()
  container.remove()
  listeners.open()
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  listeners.close()
  await flushAsync(6000)
  expect(container.querySelector('.hosted-match-loading')).toBeNull()
  expect(runtime.websocket.url).toBe('ws://default')
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(fetchMatch).toHaveBeenCalledOnce()
  expect(onJoining).not.toHaveBeenCalled()
})
