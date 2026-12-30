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
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'
import {
  enterCode,
  loadingNotice,
  submitHostedCode,
} from './hosted-player-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'
import type {
  DefaultHostedFixture,
  MockHostedRuntime,
} from './hosted-turn-notifications-fixtures.types.mts'

declare const window: {
  Module?: MockHostedRuntime
  goonkGameMenuState?: { native: { sessionState: number } }
}

let mounted: DefaultHostedFixture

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
  simulateClock()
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
    required(
      buttonByText(mounted.container, 'Reprendre la partie'),
      'hosted action',
    ),
  )
  await flushAsync()

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()

  const { open: lateSocketOpen, error: lateSocketError } = listeners

  if (listeners.open === undefined) {
    throw new Error('Missing socket callback')
  }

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
  required(lateSocketOpen, 'socket listener')()
  required(lateSocketError, 'socket listener')()

  expect(loadingNotice(mounted.container)).toBeNull()

  await flushAsync(90_000)

  expect(runtime.websocket.url).toBe('ws://next-session')
  expect(runtime.websocket.subprotocol).toBe('next-session')
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(mounted.onJoining).toHaveBeenCalledOnce()
})

it.each(['ready', 'rejected'])(
  'ignores a %s hosted lookup after the menu is removed',
  async (result) => {
    simulateClock()
    installDomStubs()

    const lookup = Promise.withResolvers()
    const request = vi.fn(() => lookup.promise)

    vi.stubGlobal('fetch', request)

    const { runtime } = createMockRuntime()

    window.Module = runtime
    mounted = mountHosted({ language: 'en' })

    const { container, controller, onJoining } = mounted

    controller.activate(
      required(buttonByText(container, 'Join with a code'), 'hosted action'),
    )
    await enterCode(container, legacyCode)
    await submitHostedCode(container)
    await flushAsync()

    expect(request).toHaveBeenCalledOnce()
    expect(loadingNotice(container)).not.toBeNull()

    controller.dispose()
    container.remove()

    const scroll = Element.prototype.scrollIntoView

    if (!vi.isMockFunction(scroll)) {
      throw new Error('Missing scroll mock')
    }

    scroll.mockClear()

    if (result === 'ready')
      lookup.resolve(jsonResponse({ matchId, playable: true }))
    else lookup.reject(new Error('Lost connection to the server'))

    await flushAsync()

    expect(loadingNotice(container)).toBeNull()
    expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()
    expect(request).toHaveBeenCalledOnce()
    expect(localStorage.getItem(storageKey)).toBeNull()
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  },
)

it('ignores a socket opening after the loading screen is disposed and cancels retry on disconnect', async () => {
  simulateClock()
  installDomStubs()

  const fetchMatch = vi.fn(async () =>
    jsonResponse({ matchId, playable: true }),
  )

  vi.stubGlobal('fetch', fetchMatch)

  const { runtime, listeners } = createMockRuntime()

  window.Module = runtime
  mounted = mountHosted({ language: 'en' })

  const { container, controller, onJoining } = mounted

  controller.activate(
    required(buttonByText(container, 'Join with a code'), 'hosted action'),
  )
  await enterCode(container, legacyCode)
  await submitHostedCode(container)
  await flushAsync()

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()

  const notice = loadingNotice(container)

  if (notice === null) {
    throw new Error('Missing connection notice')
  }

  expect(notice.textContent).toContain('Connecting')

  controller.dispose()
  container.remove()

  if (listeners.open === undefined) {
    throw new Error('Missing socket callback')
  }

  listeners.open()

  expect(loadingNotice(container)).toBeNull()

  if (listeners.close === undefined) {
    throw new Error('Missing socket callback')
  }

  listeners.close()
  await flushAsync(6000)

  expect(loadingNotice(container)).toBeNull()
  expect(runtime.websocket.url).toBe('ws://default')
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(fetchMatch).toHaveBeenCalledOnce()
  expect(onJoining).not.toHaveBeenCalled()
})
