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

it('claims invitation codes for alerts and handles all claim errors', async () => {
  const claimResponses = [
    jsonResponse({ error: 'host-offline' }, 409),
    jsonResponse({ error: 'no-seats' }, 409),
    jsonResponse({}, 401),
    jsonResponse({}, 500),
    jsonResponse({ matchId: 'bad' }, 200),
    jsonResponse({
      matchId,
      token: shortCode,
      name: 'Claimed Map',
      players: 2,
    }),
  ]
  let claimIndex = 0
  const fetchMock = vi.fn((url) => {
    const query = String(url)
    if (query.includes('/hosted/matches/claim')) {
      return Promise.resolve(claimResponses[claimIndex++])
    }
    if (query.includes('alerts=1')) {
      return Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
    }
    return Promise.resolve(jsonResponse({}, 404))
  })
  vi.stubGlobal('fetch', fetchMock)

  const view = mountHosted({ language: 'fr' })
  const joinMode = buttonByText(view.container, 'Rejoindre avec un code')
  view.controller.activate(joinMode)

  const input = view.container.querySelector('[data-hosted-seat-code]')
  const alertsButton = buttonByText(view.container, 'Alertes de tour')

  input.value = '#abcdef'
  input.dispatchEvent(new Event('input'))
  view.controller.activate(alertsButton)
  expect(view.container.textContent).toContain('numéro de la partie')

  input.value = '12'
  input.dispatchEvent(new Event('input'))
  view.controller.activate(alertsButton)
  expect(view.container.textContent).toContain('quatre lettres')

  const personalKind = view.container.querySelector(
    '[data-code-kind="personal"]',
  )
  view.controller.activate(personalKind)
  view.controller.activate(alertsButton)
  expect(view.container.textContent).toContain('Colle ton code personnel')

  const inviteKind = view.container.querySelector('[data-code-kind="invite"]')
  view.controller.activate(inviteKind)

  for (const [code, message] of [
    ['ABCD', 'Demande à l’hôte de lancer'],
    ['EFGH', 'Toutes les places ont été attribuées'],
    ['IJKL', 'Code inconnu ou invitation déjà utilisée'],
    ['MNOP', 'Impossible de vérifier le code pour le moment'],
    ['QRST', 'Impossible de vérifier le code. Réessaie.'],
    ['UVWX', 'Appuie sur Alertes de tour pour les activer.'],
  ]) {
    input.value = code
    input.dispatchEvent(new Event('input'))
    view.controller.activate(alertsButton)
    await flushAsync()
    expect(view.container.textContent).toContain(message)
  }

  view.controller.dispose()
})

function createAlertsFetchMock() {
  let alertLookups = 0
  let putReject = true
  return vi.fn((url, options = {}) => {
    const query = String(url)
    if (query.includes('alerts=1')) {
      alertLookups++
      if (alertLookups === 1) return Promise.resolve(jsonResponse({}, 500))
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

it.each(['en', 'fr'])(
  'verifies and changes turn alerts with permission feedback in %s',
  async (language) => {
    const french = language === 'fr'
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        endpoint: defaultEndpoint,
        matchId,
        token: shortCode,
        name: 'Alert Map',
      }),
    )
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

    async function clickAndExpect(message) {
      view.controller.activate(alertsButton)
      await flushAsync()
      expect(view.container.textContent).toContain(message)
    }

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

it('waits for explicit consent and ignores repeat presses while verifying or subscribing', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({ endpoint: defaultEndpoint, matchId, token: shortCode }),
  )
  const alertCheck = Promise.withResolvers()
  const subscription = Promise.withResolvers()
  const subscribe = vi.fn(() => subscription.promise)
  const getRegistration = vi.fn().mockResolvedValue({
    active: true,
    pushManager: { subscribe },
  })
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistration, ready: new Promise(() => {}) },
  })
  vi.stubGlobal('Notification', { permission: 'granted' })
  const fetchMock = vi.fn((url, options) => {
    if (String(url).endsWith('?alerts=1')) return alertCheck.promise
    return Promise.resolve(
      jsonResponse({}, options?.method === 'PUT' ? 200 : 404),
    )
  })
  vi.stubGlobal('fetch', fetchMock)

  const view = mountHosted({ language: 'fr', requested: matchId })
  await flushAsync()
  const alerts = buttonByText(view.container, 'Alertes de tour')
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

  view.controller.activate(alerts)
  view.controller.activate(alerts)
  expect(getRegistration).toHaveBeenCalledTimes(1)
  expect(subscribe).toHaveBeenCalledTimes(1)
  const savedSubscription = { endpoint: 'https://push.example/consented' }
  subscription.resolve({ toJSON: () => savedSubscription })
  await flushAsync()
  const mutations = fetchMock.mock.calls.filter(
    ([, options]) => options?.method === 'PUT',
  )
  expect(mutations).toHaveLength(1)
  expect(JSON.parse(mutations[0][1].body)).toEqual({
    subscription: savedSubscription,
    language: 'fr',
  })
  expect(alerts.getAttribute('aria-checked')).toBe('true')
  view.controller.dispose()
})
