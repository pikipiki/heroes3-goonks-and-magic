import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  defaultEndpoint,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  shortCode,
  storageKey,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'

declare const window: { Module?: unknown }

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
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it.each(['active registration', 'delayed service worker'])(
  'waits for explicit consent with %s and ignores repeat presses',
  async (registrationState) => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ endpoint: defaultEndpoint, matchId, token: shortCode }),
    )

    const alertCheck = Promise.withResolvers()
    const subscription = Promise.withResolvers()
    const subscribe = vi.fn(() => subscription.promise)
    const activeRegistration = {
      active: true,
      pushManager: { subscribe },
    }
    const alreadyActive = registrationState === 'active registration'
    const registrationReady = Promise.withResolvers()
    const getRegistration = vi
      .fn()
      .mockResolvedValue(alreadyActive ? activeRegistration : null)

    vi.stubGlobal('navigator', {
      serviceWorker: { getRegistration, ready: registrationReady.promise },
    })
    vi.stubGlobal('Notification', { permission: 'granted' })

    const fetchMock = vi.fn((url: string | URL, options?: RequestInit) => {
      if (String(url).endsWith('?alerts=1')) return alertCheck.promise

      return Promise.resolve(
        jsonResponse({}, options?.method === 'PUT' ? 200 : 404),
      )
    })

    vi.stubGlobal('fetch', fetchMock)

    const view = mountHosted({ language: 'fr', requested: matchId })

    await flushAsync()

    const alerts = buttonByText(view.container, 'Alertes de tour')

    if (alerts === undefined) {
      throw new Error('Missing turn alerts button')
    }

    view.controller.activate(alerts)
    view.controller.activate(alerts)

    expect(subscribe).not.toHaveBeenCalled()
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).endsWith('?alerts=1')),
    ).toHaveLength(1)

    alertCheck.resolve(jsonResponse({ matchId, alertsEnabled: false }))
    await flushAsync()

    expect(alerts.getAttribute('aria-checked')).toBe('false')
    expect(subscribe).not.toHaveBeenCalled()

    if (!alreadyActive) {
      view.controller.activate(alerts)
      await flushAsync()

      expect(view.container.textContent).toContain(
        'Les notifications ne sont pas disponibles ici.',
      )

      registrationReady.resolve(activeRegistration)
      await flushAsync()

      expect(getRegistration).toHaveBeenCalledTimes(2)
      expect(alerts.getAttribute('aria-checked')).toBe('false')
      expect(subscribe).not.toHaveBeenCalled()
    }

    view.controller.activate(alerts)
    view.controller.activate(alerts)

    expect(getRegistration).toHaveBeenCalledTimes(alreadyActive ? 1 : 2)
    expect(subscribe).toHaveBeenCalledTimes(1)

    const savedSubscription = { endpoint: 'https://push.example/consented' }

    subscription.resolve({ toJSON: () => savedSubscription })
    await flushAsync()

    const mutations = fetchMock.mock.calls.filter(
      ([, options]) => options?.method === 'PUT',
    )

    expect(mutations).toHaveLength(1)

    if (typeof mutations[0]?.[1]?.body !== 'string') {
      throw new Error('Missing subscription body')
    }

    expect(JSON.parse(mutations[0][1].body)).toEqual({
      subscription: savedSubscription,
      language: 'fr',
    })
    expect(alerts.getAttribute('aria-checked')).toBe('true')

    view.controller.dispose()
  },
)
