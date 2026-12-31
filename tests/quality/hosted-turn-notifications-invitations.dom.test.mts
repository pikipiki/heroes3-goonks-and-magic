import { required } from '../../src/browser/required-value.mts'
import { requireFixture } from './node-fixture.mts'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountJoinWithAlerts,
  shortCode,
  simulateClock,
} from './hosted-turn-notifications-fixtures.mts'
import {
  enterCode,
  invitationCode,
  personalCode,
} from './hosted-player-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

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
  simulateClock()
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
    const claimRequests: { code: string; claimId: string }[] = []
    const fetchMock = vi.fn(
      (url: string | URL, options: { method: string; body: string }) => {
        const address = new URL(url)

        if (address.pathname === '/hosted/matches/claim') {
          expect(options.method).toBe('POST')

          claimRequests.push(
            requireFixture(JSON.parse(options.body), 'hostedClaim'),
          )

          return Promise.resolve(claimResponses.shift())
        }

        if (address.searchParams.get('alerts') === '1') {
          return Promise.resolve(
            jsonResponse({ matchId, alertsEnabled: false }),
          )
        }

        return Promise.resolve(jsonResponse({}, 404))
      },
    )

    vi.stubGlobal('fetch', fetchMock)

    const view = await mountJoinWithAlerts({ language })
    const { alerts, container } = view
    const { user } = playerControls(container)

    const submitCode = async (code: string): Promise<void> => {
      await enterCode(view.container, code)
      view.controller.activate(required(alerts, 'turn alerts'))
    }

    await submitCode('#abcdef')

    expect(view.container.textContent).toContain(messages.number)

    await submitCode('12')

    expect(view.container.textContent).toContain(messages.format)

    await user.click(personalCode(container))
    await submitCode('12')

    expect(view.container.textContent).toContain(messages.personal)
    expect(fetchMock).not.toHaveBeenCalled()

    await user.click(invitationCode(container))

    const invitations = ['ABCD', 'EFGH', 'IJKL', 'MNOP', 'QRST', 'UVWX', 'XYZT']

    for (const [index, code] of invitations.entries()) {
      await submitCode(code)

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
  const attempts: {
    code: string
    claimId: string
    trackingId: string | null
  }[] = []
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
    vi.fn((url: string | URL, options: { method: string; body: string }) => {
      const address = new URL(url)

      if (address.pathname === '/hosted/matches/claim') {
        attempts.push({
          trackingId: address.searchParams.get('attempt'),
          ...requireFixture(JSON.parse(options.body), 'hostedClaim'),
        })

        return Promise.resolve(responses.shift())
      }

      if (address.searchParams.get('alerts') === '1') {
        return Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
      }

      return Promise.resolve(jsonResponse({}, 404))
    }),
  )

  const view = await mountJoinWithAlerts({ language: 'en' })
  const { alerts } = view

  await enterCode(view.container, 'ABCD')
  view.controller.activate(required(alerts, 'turn alerts'))
  await flushAsync()

  expect(view.container.textContent).toContain(wording.en.results[0])

  view.controller.activate(required(alerts, 'turn alerts'))
  await flushAsync()

  expect(view.container.textContent).toContain(wording.en.results.at(-1))
  expect(attempts).toHaveLength(2)

  const [firstRequest, retryRequest] = attempts

  if (firstRequest === undefined || retryRequest === undefined) {
    throw new Error('Missing claim attempts')
  }

  expect(firstRequest.claimId).toBeTruthy()
  expect(retryRequest.claimId).toBe(firstRequest.claimId)
  expect(retryRequest.code).toBe(firstRequest.code)
  expect(retryRequest.trackingId).not.toBe(firstRequest.trackingId)
  expect(view.onJoining).not.toHaveBeenCalled()

  view.controller.dispose()
})
