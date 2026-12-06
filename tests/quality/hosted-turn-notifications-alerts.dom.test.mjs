import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  defaultEndpoint,
  defaultPool,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  secondMatchId,
  shortCode,
  storageKey,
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
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

function createAlertsFetchMock() {
  let alertLookups = 0
  let putReject = true
  return vi.fn((url, options = {}) => {
    const query = String(url)
    if (query.includes('alerts=1')) {
      alertLookups++
      if (alertLookups === 1) {
        return Promise.resolve(
          jsonResponse({ matchId: secondMatchId, alertsEnabled: true }),
        )
      }
      if (alertLookups === 2) {
        return Promise.resolve(jsonResponse({ matchId, alertsEnabled: 'true' }))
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
  })
}

function rememberAlertGame() {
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

it('reuses the in-flight alert lookup when the same personal code fires input and change', async () => {
  rememberAlertGame()
  let resolveTypedLookup
  const typedLookup = new Promise((resolve) => {
    resolveTypedLookup = resolve
  })
  const fetchMock = vi.fn((url) =>
    String(url).includes('alerts=1')
      ? Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
      : Promise.resolve(jsonResponse({}, 404)),
  )
  vi.stubGlobal('fetch', fetchMock)
  const view = mountHosted({ language: 'en', requested: matchId })
  try {
    await flushAsync()
    fetchMock.mockClear()
    fetchMock.mockImplementation((url) =>
      String(url).includes('alerts=1')
        ? typedLookup
        : Promise.resolve(jsonResponse({}, 404)),
    )
    const input = view.container.querySelector('[data-hosted-seat-code]')
    input.value = shortCode
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new Event('change'))
    const lookups = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes('alerts=1'),
    )
    expect(lookups).toHaveLength(1)
    resolveTypedLookup(jsonResponse({ matchId, alertsEnabled: true }))
    await flushAsync()
    expect(
      buttonByText(view.container, 'Turn alerts').getAttribute('aria-checked'),
    ).toBe('true')
  } finally {
    view.controller.dispose()
  }
})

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
    let pushManager = null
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
    const alertsButton = buttonByText(
      view.container,
      french ? 'Alertes de tour' : 'Turn alerts',
    )
    expect(alertsButton.hasAttribute('aria-checked')).toBe(false)

    async function clickAndExpect(message) {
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

    const input = view.container.querySelector('[data-hosted-seat-code]')
    input.value = shortCode
    input.dispatchEvent(new Event('input'))
    await flushAsync()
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

  const view = mountHosted({
    language: 'en',
    endpoint: defaultEndpoint,
    poolEndpoint: defaultPool,
  })
  view.controller.activate(buttonByText(view.container, 'Join with a code'))
  const input = view.container.querySelector('[data-hosted-seat-code]')
  input.value = shortCode
  input.dispatchEvent(new Event('input'))
  const alertsButton = buttonByText(view.container, 'Turn alerts')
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
      .fn()
      .mockReturnValueOnce(firstLookup.promise)
      .mockReturnValueOnce(nextLookup.promise)
    vi.stubGlobal('fetch', fetchMock)
    const { controller, container } = mountHosted({ language: 'en' })
    try {
      controller.activate(buttonByText(container, 'Join with a code'))
      const input = container.querySelector('[data-hosted-seat-code]')
      const alerts = buttonByText(container, 'Turn alerts')
      const requestAlertStatus = (code) => {
        input.value = code
        input.dispatchEvent(new Event('input'))
        controller.activate(alerts)
      }

      requestAlertStatus(shortCode)
      expect(fetchMock).toHaveBeenCalledTimes(1)
      const firstRequest = fetchMock.mock.calls[0][1]
      expect(firstRequest.headers.Authorization).toBe(`Bearer ${shortCode}`)

      if (change === 'a closed menu') {
        controller.dispose()
        container.remove()
        expect(firstRequest.signal.aborted).toBe(true)
      } else {
        requestAlertStatus('EFGH5678JKMN')
        expect(fetchMock).toHaveBeenCalledTimes(2)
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
