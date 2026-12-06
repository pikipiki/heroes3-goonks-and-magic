import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultEndpoint,
  dispatchEngineState,
  flushAsync,
  installDomStubs,
  jsonResponse,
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

it('allows retrying when the native join export is ready before the socket bridge', async () => {
  const fetchMatch = vi.fn(async (_url, options) => {
    expect(options.headers.Authorization).toBe(`Bearer ${shortCode}`)
    return jsonResponse({ matchId, playable: true, name: 'Pending bridge' })
  })
  vi.stubGlobal('fetch', fetchMatch)
  const { runtime } = createMockRuntime((listeners) => {
    listeners.open?.()
    dispatchEngineState({ sessionState: 6, onlineGame: true })
  })
  window.Module = { _vcmiJoinHostedMatch: runtime._vcmiJoinHostedMatch }
  dispatchEngineState({ sessionState: 0 })
  mounted = mountHosted({ language: 'en', poolEndpoint: '' })
  const { container, controller, onJoining } = mounted
  controller.activate(buttonByText(container, 'Join with a code'))
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = shortCode
  input.dispatchEvent(new Event('input'))
  const join = container.querySelector('[data-hosted-play]')

  controller.activate(join)
  await flushAsync(300)
  expect(container.textContent).toContain(
    'The game connection was interrupted. Try again.',
  )
  expect(join.disabled).toBe(false)
  expect(input.value).toBe(shortCode)
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()

  window.Module = runtime
  controller.activate(join)
  await flushAsync()
  expect(runtime._vcmiJoinHostedMatch).toHaveBeenCalledOnce()
  expect(onJoining).toHaveBeenCalledOnce()
  expect(input.value).toBe('')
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
    expect(controller.activate(buttonByText(container, 'My games (1)'))).toBe(
      true,
    )
    await flushAsync()
    const staleSeat = container.querySelector(`[data-saved-id="${matchId}"]`)
    expect(staleSeat.textContent).toContain('Erathia')

    localStorage.removeItem(storageKey)
    fetchMatch.mockClear()
    expect(controller.activate(staleSeat)).toBe(true)
    await flushAsync()
    expect(container.querySelector('.hosted-game-library').hidden).toBe(false)
    expect(container.querySelector('#hosted-saved-panel').hidden).toBe(true)
    expect(fetchMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()
  } finally {
    controller.dispose()
  }
})
