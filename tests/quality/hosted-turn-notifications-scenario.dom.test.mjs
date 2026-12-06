import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultEndpoint,
  flushAsync,
  installDomStubs,
  jsonResponse,
  legacyCode,
  matchId,
  mountHosted,
} from './hosted-turn-notifications-fixtures.mjs'

beforeEach(() => {
  vi.useFakeTimers()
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

it.each([
  { receiptTop: 290, expectedScroll: 50 },
  { receiptTop: 230, expectedScroll: 0 },
])(
  'waits for the pilot scenario and reveals the receipt at $receiptTop px',
  async ({ receiptTop, expectedScroll }) => {
    const scenario = { id: 'scenario-one', name: 'The King and Queen' }
    const readiness = Promise.withResolvers()
    const fetchMock = vi.fn((_url, options) => {
      if (options.method === 'POST') return readiness.promise
      return Promise.resolve(
        jsonResponse({
          matchId,
          playable: false,
          scenarioStatus: 'choose',
          scenarios: [scenario],
        }),
      )
    })
    vi.stubGlobal('fetch', fetchMock)
    const { runtime } = createMockRuntime()
    window.Module = runtime
    const { container, controller, onJoining } = mountHosted({ language: 'en' })
    controller.activate(buttonByText(container, 'Join with a code'))
    const scenarioSelect = () =>
      [...container.querySelectorAll('label')]
        .find((label) => label.textContent.startsWith('Hosted match scenario'))
        ?.querySelector('select')
    expect(scenarioSelect()).toBeUndefined()
    expect(buttonByText(container, 'Start with this scenario')).toBeUndefined()
    const input = container.querySelector('[data-hosted-seat-code]')
    input.value = legacyCode
    input.dispatchEvent(new Event('input'))
    controller.activate(container.querySelector('[data-hosted-play]'))
    await flushAsync()

    const start = buttonByText(container, 'Start with this scenario')
    expect(scenarioSelect().value).toBe(scenario.id)
    expect(container.textContent).toContain(
      'Choose the map for the server to start.',
    )
    expect(start.disabled).toBe(false)
    controller.activate(start)
    await flushAsync()
    expect(start.disabled).toBe(true)
    expect(fetchMock).toHaveBeenLastCalledWith(
      defaultEndpoint,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ scenario: scenario.id }),
      }),
    )

    const status = start.nextElementSibling
    expect(status.getAttribute('role')).toBe('status')
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 320, 280),
    )
    vi.spyOn(status, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, receiptTop, 320, 40),
    )
    readiness.resolve(jsonResponse({}, 202))
    await flushAsync()
    expect(container.scrollTop).toBe(expectedScroll)
    expect(start.isConnected).toBe(false)
    expect(scenarioSelect()).toBeUndefined()
    expect(container.textContent).toContain(
      'The server is starting the scenario.',
    )
    expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()

    controller.activate(container.querySelector('[data-hosted-play]'))
    await flushAsync()
    const nextStart = buttonByText(container, 'Start with this scenario')
    expect(nextStart.isConnected).toBe(true)
    expect(nextStart).not.toBe(start)
    input.value = ''
    input.dispatchEvent(new Event('input'))
    expect(scenarioSelect()).toBeUndefined()
    expect(nextStart.isConnected).toBe(false)
    controller.dispose()
  },
)
