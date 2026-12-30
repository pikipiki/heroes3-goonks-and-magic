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
  matchId,
  mountHosted,
  shortCode,
  storageKey,
  holdConnectionLimits,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'
import type {
  DefaultHostedFixture,
  MockHostedRuntime,
} from './hosted-turn-notifications-fixtures.types.mts'

declare const window: {
  Module?: MockHostedRuntime
  goonkGameMenuState?: { native: { sessionState: number } }
}

let limits: ReturnType<typeof holdConnectionLimits>
let mounted: DefaultHostedFixture
let reports: (string | null)[]

beforeEach(() => {
  simulateClock()
  installDomStubs()
  limits = holdConnectionLimits()
  reports = []
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      endpoint: defaultPool,
      matchId,
      token: shortCode,
      name: 'Arena',
      players: 2,
    }),
  )
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, options: RequestInit = {}) => {
      if (options.method === 'POST')
        reports.push(new URL(url).searchParams.get('result'))

      return jsonResponse({
        matchId,
        name: 'Arena',
        players: 2,
        playable: true,
      })
    }),
  )
  window.goonkGameMenuState = { native: { sessionState: 0 } }
})

afterEach(() => {
  mounted.controller.dispose()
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

const limitsOf = (duration: number) =>
  limits.filter((limit) => limit.duration === duration)

async function resumeMatch(
  onJoin?: Parameters<typeof createMockRuntime>[0],
): Promise<MockHostedRuntime> {
  const { runtime } = createMockRuntime(onJoin)

  window.Module = runtime
  mounted = mountHosted({ language: 'en', requested: matchId })
  await flushAsync()
  mounted.controller.activate(
    required(buttonByText(mounted.container, 'Resume match'), 'hosted action'),
  )
  await flushAsync()

  return runtime
}

it('retries once when the socket never opens, then reports the limit once', async () => {
  const runtime = await resumeMatch()

  await flushAsync(30000)

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(limitsOf(30000)).toHaveLength(1)

  required(limitsOf(30000)[0], 'connection limit').expire()
  await flushAsync(300)

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledTimes(2)
  expect(limitsOf(30000)).toHaveLength(2)

  required(limitsOf(30000)[0], 'connection limit').expire()
  await flushAsync()

  expect(mounted.container.textContent).not.toContain('was interrupted')

  required(limitsOf(30000)[1], 'connection limit').expire()
  await flushAsync()

  expect(mounted.container.textContent).toContain(
    'The game connection was interrupted.',
  )
  expect(reports).toEqual(['socket-timeout'])
  expect(mounted.onJoining).not.toHaveBeenCalled()
  expect(runtime.websocket.url).toBe('ws://default')
})

it('replaces the socket limit after opening and ignores every limit once connected', async () => {
  const runtime = await resumeMatch((listeners) => {
    if (listeners.open === undefined) {
      throw new Error('Missing socket listener')
    }

    return listeners.open()
  })

  expect(limitsOf(90000)).toHaveLength(1)

  required(limitsOf(30000)[0], 'connection limit').expire()
  await flushAsync(300)

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()

  required(limitsOf(90000)[0], 'connection limit').expire()
  await flushAsync(300)

  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledTimes(2)

  dispatchEngineState({ sessionState: 6, onlineGame: true })
  await flushAsync()

  expect(mounted.onJoining).toHaveBeenCalledOnce()

  for (const limit of limits) limit.expire()

  await flushAsync(300)

  expect(reports).toEqual(['connected'])
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledTimes(2)
  expect(mounted.onJoining).toHaveBeenCalledOnce()
})

it('reports a match that opens its socket but never finishes loading', async () => {
  const runtime = await resumeMatch((listeners) => {
    if (listeners.open === undefined) {
      throw new Error('Missing socket listener')
    }

    return listeners.open()
  })

  expect(screen.getByText('Loading the match…')).toBeTruthy()

  required(limitsOf(90000)[0], 'connection limit').expire()
  await flushAsync(300)
  required(limitsOf(90000)[1], 'connection limit').expire()
  await flushAsync()

  expect(reports).toEqual(['load-timeout'])
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledTimes(2)
  expect(screen.queryByText('Loading the match…')).toBeNull()
})
