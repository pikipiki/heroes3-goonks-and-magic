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
} from './hosted-turn-notifications-fixtures.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

let limits
let mounted
let reports

beforeEach(() => {
  vi.useFakeTimers()
  installDomStubs()
  limits = controlNetworkLimits()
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
    vi.fn(async (url, options = {}) => {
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

const limitsOf = (duration) =>
  limits.filter((limit) => limit.duration === duration)

async function resumeMatch(onJoin) {
  const { runtime } = createMockRuntime(onJoin)
  window.Module = runtime
  mounted = mountHosted({ language: 'en', requested: matchId })
  await flushAsync()
  mounted.controller.activate(buttonByText(mounted.container, 'Resume match'))
  await flushAsync()
  return runtime
}

it('retries once when the socket never opens, then reports the limit once', async () => {
  const runtime = await resumeMatch()
  await flushAsync(30000)
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(limitsOf(30000)).toHaveLength(1)

  limitsOf(30000)[0].expire()
  await flushAsync(300)
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledTimes(2)
  expect(limitsOf(30000)).toHaveLength(2)

  limitsOf(30000)[0].expire()
  await flushAsync()
  expect(mounted.container.textContent).not.toContain('was interrupted')
  limitsOf(30000)[1].expire()
  await flushAsync()
  expect(mounted.container.textContent).toContain(
    'The game connection was interrupted.',
  )
  expect(reports).toEqual(['socket-timeout'])
  expect(mounted.onJoining).not.toHaveBeenCalled()
  expect(runtime.websocket.url).toBe('ws://default')
})

it('replaces the socket limit after opening and ignores every limit once connected', async () => {
  const runtime = await resumeMatch((listeners) => listeners.open())
  expect(limitsOf(90000)).toHaveLength(1)
  limitsOf(30000)[0].expire()
  await flushAsync(300)
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()

  limitsOf(90000)[0].expire()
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
  const runtime = await resumeMatch((listeners) => listeners.open())
  expect(screen.getByText('Loading the match…')).toBeTruthy()
  limitsOf(90000)[0].expire()
  await flushAsync(300)
  limitsOf(90000)[1].expire()
  await flushAsync()
  expect(reports).toEqual(['load-timeout'])
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledTimes(2)
  expect(screen.queryByText('Loading the match…')).toBeNull()
})
