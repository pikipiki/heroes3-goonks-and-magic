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
  mountJoinWithAlerts,
  secondMatchId,
  shortCode,
  storageKey,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'
import { enterCode } from './hosted-player-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'
import type { Mock } from 'vitest'

declare const window: { Module?: unknown; goonkGameMenuState?: unknown }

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

function createAlertsFetchMock(): Mock<
  (
    url: string,
    options?: { method?: string; signal?: AbortSignal },
  ) => Promise<ReturnType<typeof jsonResponse>>
> {
  let alertLookups = 0
  let putReject = true

  return vi.fn(
    (url: string, options: { method?: string; signal?: AbortSignal } = {}) => {
      const query = String(url)

      if (query.includes('alerts=1')) {
        alertLookups++

        if (alertLookups === 1) {
          return Promise.resolve(
            jsonResponse({ matchId: secondMatchId, alertsEnabled: true }),
          )
        }

        if (alertLookups === 2) {
          return Promise.resolve(
            jsonResponse({ matchId, alertsEnabled: 'true' }),
          )
        }

        return Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
      }

      if (options.method === 'PUT') {
        if (putReject) {
          putReject = false

          return Promise.resolve(jsonResponse({}, 500))
        }

        return Promise.resolve(jsonResponse({ ok: true }))
      }

      if (options.method === 'DELETE') {
        return Promise.resolve(jsonResponse({ ok: true }))
      }

      return Promise.resolve(jsonResponse({}, 404))
    },
  )
}

function rememberAlertGame(): void {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      endpoint: defaultEndpoint,
      matchId,
      token: shortCode,
      name: 'Alert Map',
    }),
  )
}

it.each(['en', 'fr'])(
  'verifies and changes turn alerts with permission feedback in %s',
  async (language) => {
    const french = language === 'fr'

    rememberAlertGame()

    const fetchMock = createAlertsFetchMock()

    vi.stubGlobal('fetch', fetchMock)

    const subscribe = vi.fn().mockResolvedValue({
      toJSON: () => ({ endpoint: 'https://push.example/1' }),
    })
    let pushManager: { subscribe: typeof subscribe } | null = null

    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: vi.fn(() =>
          Promise.resolve(pushManager ? { active: true, pushManager } : null),
        ),
        ready: new Promise(() => {}),
      },
    })

    const view = mountHosted({ language, requested: matchId })

    await flushAsync()

    const alertsButton = required(
      buttonByText(view.container, french ? 'Alertes de tour' : 'Turn alerts'),
      'alerts button',
    )

    expect(alertsButton.hasAttribute('aria-checked')).toBe(false)

    async function clickAndExpect(message: string): Promise<void> {
      view.controller.activate(alertsButton)
      await flushAsync()

      expect(view.container.textContent).toContain(message)
    }

    await clickAndExpect(
      french
        ? 'Le serveur n’a pas confirmé l’état des alertes.'
        : 'The server could not confirm the alert status.',
    )

    expect(alertsButton.hasAttribute('aria-checked')).toBe(false)
    expect(subscribe).not.toHaveBeenCalled()

    await clickAndExpect(
      french
        ? 'Appuie sur Alertes de tour pour les activer.'
        : 'Tap Turn alerts to switch them on.',
    )

    await clickAndExpect(
      french
        ? 'Les notifications ne sont pas disponibles ici'
        : 'Notifications are unavailable',
    )

    pushManager = { subscribe }
    vi.stubGlobal('Notification', { permission: 'denied' })
    await clickAndExpect(
      french
        ? 'Autorise les notifications de ce site'
        : 'Allow notifications for this site',
    )

    vi.stubGlobal('Notification', { permission: 'granted' })
    await clickAndExpect(
      french
        ? 'Vérifie le code, la connexion'
        : 'Check the seat code, connection',
    )

    await clickAndExpect(
      french
        ? 'Alertes activées pour cette place.'
        : 'Alerts enabled for this seat.',
    )

    await clickAndExpect(
      french
        ? 'Alertes désactivées pour cette place.'
        : 'Alerts disabled for this seat.',
    )

    expect(fetchMock).toHaveBeenCalled()

    view.controller.dispose()
  },
)

it('retries an unverified alert status after an endpoint fallback and a network failure', async () => {
  const subscribe = vi.fn()
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(jsonResponse({}, 401))
    .mockResolvedValueOnce(jsonResponse({}, 500))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(jsonResponse({ matchId, alertsEnabled: false }))

  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('navigator', {
    serviceWorker: {
      getRegistration: () => Promise.reject(new Error('sw-off')),
      ready: Promise.resolve({ pushManager: { subscribe } }),
    },
  })

  const view = await mountJoinWithAlerts({ language: 'en' })

  await enterCode(view.container, shortCode)

  const alertsButton = required(view.alerts, 'alerts button')

  view.controller.activate(alertsButton)
  await flushAsync()

  expect(view.container.textContent).toContain(
    'The server could not confirm the alert status.',
  )
  expect(alertsButton.hasAttribute('aria-checked')).toBe(false)

  view.controller.activate(alertsButton)
  await flushAsync()

  expect(alertsButton.hasAttribute('aria-checked')).toBe(false)

  view.controller.activate(alertsButton)
  await flushAsync()

  expect(alertsButton.getAttribute('aria-checked')).toBe('false')
  expect(view.container.textContent).toContain(
    'Tap Turn alerts to switch them on.',
  )
  expect(subscribe).not.toHaveBeenCalled()

  view.controller.dispose()
})

it.each(['a different personal code', 'a closed menu'])(
  'ignores the manual alert response after %s',
  async (change) => {
    const firstLookup = Promise.withResolvers()
    const nextLookup = Promise.withResolvers()
    const fetchMock = vi
      .fn<
        (
          url: string,
          options: { signal: AbortSignal; headers: { Authorization: string } },
        ) => Promise<unknown>
      >()
      .mockReturnValueOnce(firstLookup.promise)
      .mockReturnValueOnce(nextLookup.promise)

    vi.stubGlobal('fetch', fetchMock)

    const { controller, container, alerts } = await mountJoinWithAlerts({
      language: 'en',
    })

    try {
      if (alerts === undefined) {
        throw new Error('Missing alerts button')
      }

      const requestAlertStatus = async (code: string): Promise<void> => {
        await enterCode(container, code)
        controller.activate(alerts)
      }

      await requestAlertStatus(shortCode)

      expect(fetchMock).toHaveBeenCalledTimes(1)

      const firstRequest = required(fetchMock.mock.calls[0], 'first request')[1]

      expect(firstRequest.headers.Authorization).toBe(`Bearer ${shortCode}`)

      if (change === 'a closed menu') {
        controller.dispose()
        container.remove()

        expect(firstRequest.signal.aborted).toBe(true)
      } else {
        await requestAlertStatus('EFGH5678JKMN')

        expect(fetchMock).toHaveBeenCalledTimes(2)

        if (fetchMock.mock.calls[1] === undefined) {
          throw new Error('Missing second request')
        }

        expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(
          'Bearer EFGH5678JKMN',
        )
      }

      firstLookup.resolve(jsonResponse({ matchId, alertsEnabled: false }))
      await flushAsync()

      expect(alerts.hasAttribute('aria-checked')).toBe(false)
      expect(container.textContent).not.toContain('Tap Turn alerts')

      if (change !== 'a closed menu') {
        nextLookup.resolve(
          jsonResponse({ matchId: secondMatchId, alertsEnabled: true }),
        )
        await flushAsync()

        expect(alerts.getAttribute('aria-checked')).toBe('true')
      }
    } finally {
      controller.dispose()
    }
  },
)
