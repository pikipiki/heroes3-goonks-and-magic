import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  shortCode,
} from './hosted-turn-notifications-fixtures.mjs'

const wording = {
  fr: {
    join: 'Rejoindre avec un code',
    alerts: 'Alertes de tour',
    number: 'numéro de la partie',
    format: 'quatre lettres',
    personal: 'Colle ton code personnel',
    pending: 'Vérification du code d’invitation',
    results: [
      'Demande à l’hôte de lancer',
      'Toutes les places ont été attribuées',
      'Code inconnu ou invitation déjà utilisée',
      'Impossible de vérifier le code pour le moment',
      'Impossible de vérifier le code. Réessaie.',
      'Impossible de vérifier le code. Réessaie.',
      'Appuie sur Alertes de tour pour les activer.',
    ],
  },
  en: {
    join: 'Join with a code',
    alerts: 'Turn alerts',
    number: 'This is the match number',
    format: 'four-letter invitation code',
    personal: 'Paste your personal code',
    pending: 'Checking the invitation code',
    results: [
      'Ask the host to launch the game',
      'All seats are taken',
      'Unknown game code or already used invitation',
      'Could not verify the code right now',
      'Could not verify the code. Try again.',
      'Could not verify the code. Try again.',
      'Tap Turn alerts to switch them on.',
    ],
  },
}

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
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

it.each(Object.entries(wording))(
  'shows invitation and alert outcomes in %s without launching the match',
  async (language, messages) => {
    const claimResponses = [
      jsonResponse({ error: 'host-offline' }, 409),
      jsonResponse({ error: 'no-seats' }, 409),
      jsonResponse({}, 401),
      jsonResponse({}, 500),
      jsonResponse({ matchId: 'bad' }, 200),
      jsonResponse({ matchId }, 200),
      jsonResponse({
        matchId,
        token: shortCode,
        name: 'Claimed Map',
        players: 2,
      }),
    ]
    const claimRequests = []
    const fetchMock = vi.fn((url, options) => {
      const address = new URL(url)
      if (address.pathname === '/hosted/matches/claim') {
        expect(options.method).toBe('POST')
        claimRequests.push(JSON.parse(options.body))
        return Promise.resolve(claimResponses.shift())
      }
      if (address.searchParams.get('alerts') === '1') {
        return Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
      }
      return Promise.resolve(jsonResponse({}, 404))
    })
    vi.stubGlobal('fetch', fetchMock)

    const view = mountHosted({ language })
    view.controller.activate(buttonByText(view.container, messages.join))
    const input = view.container.querySelector('[data-hosted-seat-code]')
    const alerts = buttonByText(view.container, messages.alerts)
    const enterCode = (code) => {
      input.value = code
      input.dispatchEvent(new Event('input'))
      view.controller.activate(alerts)
    }

    enterCode('#abcdef')
    expect(view.container.textContent).toContain(messages.number)
    enterCode('12')
    expect(view.container.textContent).toContain(messages.format)
    view.controller.activate(
      view.container.querySelector('[data-code-kind="personal"]'),
    )
    view.controller.activate(alerts)
    expect(view.container.textContent).toContain(messages.personal)
    expect(fetchMock).not.toHaveBeenCalled()

    view.controller.activate(
      view.container.querySelector('[data-code-kind="invite"]'),
    )
    const invitations = ['ABCD', 'EFGH', 'IJKL', 'MNOP', 'QRST', 'UVWX', 'XYZT']
    for (const [index, code] of invitations.entries()) {
      enterCode(code)
      expect(view.container.textContent).toContain(messages.pending)
      await flushAsync()
      expect(view.container.textContent).toContain(messages.results[index])
    }
    expect(claimRequests.map(({ code }) => code)).toEqual(invitations)
    expect(new Set(claimRequests.map(({ claimId }) => claimId)).size).toBe(
      invitations.length,
    )
    expect(view.onJoining).not.toHaveBeenCalled()
    view.controller.dispose()
  },
)

it('retains the invitation claim identity when the same code is retried', async () => {
  const attempts = []
  const responses = [
    jsonResponse({ error: 'host-offline' }, 409),
    jsonResponse({
      matchId,
      token: shortCode,
      name: 'Claimed Map',
      players: 2,
    }),
  ]
  vi.stubGlobal(
    'fetch',
    vi.fn((url, options) => {
      const address = new URL(url)
      if (address.pathname === '/hosted/matches/claim') {
        attempts.push({
          trackingId: address.searchParams.get('attempt'),
          ...JSON.parse(options.body),
        })
        return Promise.resolve(responses.shift())
      }
      if (address.searchParams.get('alerts') === '1') {
        return Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
      }
      return Promise.resolve(jsonResponse({}, 404))
    }),
  )

  const view = mountHosted({ language: 'en' })
  view.controller.activate(buttonByText(view.container, wording.en.join))
  const input = view.container.querySelector('[data-hosted-seat-code]')
  const alerts = buttonByText(view.container, wording.en.alerts)
  input.value = 'ABCD'
  input.dispatchEvent(new Event('input'))
  view.controller.activate(alerts)
  await flushAsync()
  expect(view.container.textContent).toContain(wording.en.results[0])

  view.controller.activate(alerts)
  await flushAsync()
  expect(view.container.textContent).toContain(wording.en.results.at(-1))
  expect(attempts).toHaveLength(2)
  const [firstRequest, retryRequest] = attempts
  expect(firstRequest.claimId).toBeTruthy()
  expect(retryRequest.claimId).toBe(firstRequest.claimId)
  expect(retryRequest.code).toBe(firstRequest.code)
  expect(retryRequest.trackingId).not.toBe(firstRequest.trackingId)
  expect(view.onJoining).not.toHaveBeenCalled()
  view.controller.dispose()
})
