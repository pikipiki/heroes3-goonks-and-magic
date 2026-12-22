import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  mountHostedTurnNotifications,
  requestedHostedMatch,
} from '../../web/hosted-turn-notifications.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  defaultEndpoint,
  defaultPool,
  flushAsync,
  installDomStubs,
  jsonResponse,
  legacyCode,
  matchId,
  mountHosted,
  presenceLabels,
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
  delete window.goonkGameMenuState
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('parses requestedHostedMatch and skips mounting without endpoint or key', () => {
  expect(requestedHostedMatch(`?match=${matchId}`)).toBe(matchId)
  expect(requestedHostedMatch('?match=bad')).toBeNull()
  expect(requestedHostedMatch('')).toBeNull()
  expect(
    mountHostedTurnNotifications(
      document.createElement('div'),
      { endpoint: '', publicKey: '' },
      () => 'en',
      vi.fn(),
    ),
  ).toBeUndefined()
})

function createOccupancyFetchMock() {
  let previewCalls = 0
  const previews = [
    jsonResponse({
      matchId,
      players: 4,
      connectedPlayers: 1,
      computerPlayers: 2,
      canDelete: false,
      isHost: true,
    }),
    jsonResponse({
      matchId,
      players: 4,
      connectedPlayers: 0,
      computerPlayers: 0,
      canDelete: true,
      isHost: false,
    }),
    new Error('Temporary presence lookup failure'),
    jsonResponse({}, 500),
    jsonResponse({}, 401),
  ]
  return vi.fn((url) => {
    if (String(url).includes('preview=1')) {
      const preview = previews[previewCalls++] ?? jsonResponse({}, 401)
      return preview instanceof Error
        ? Promise.reject(preview)
        : Promise.resolve(preview)
    }
    return Promise.resolve(jsonResponse({ matchId, alertsEnabled: true }))
  })
}

it.each(Object.keys(presenceLabels))(
  'keeps saved seats when presence is unavailable (%s)',
  async (language) => {
    const labels = presenceLabels[language]
    localStorage.setItem(
      storageKey,
      JSON.stringify([
        {
          endpoint: defaultPool,
          matchId,
          token: shortCode,
          name: 'Erathia',
          players: 4,
        },
        {
          endpoint: defaultEndpoint,
          matchId: secondMatchId,
          token: legacyCode,
          name: 'Legacy',
          players: 2,
        },
      ]),
    )
    vi.stubGlobal('fetch', createOccupancyFetchMock())

    const view = mountHosted({ requested: matchId, language })
    await flushAsync()
    expect(view.container.textContent).toContain(`1/4 ${labels.connected}`)
    expect(view.container.textContent).toContain(labels.computers)

    await flushAsync(15000)
    expect(view.container.textContent).toContain(labels.hostOnly)
    expect(view.container.textContent).toContain(`0/4 ${labels.connected}`)

    await flushAsync(15000)
    expect(view.container.textContent).not.toContain(`0/4 ${labels.connected}`)
    expect(JSON.parse(localStorage.getItem(storageKey))).toHaveLength(2)

    expect(view.controller.back()).toBe(true)
    expect(
      screen.getByRole('heading', {
        name: language === 'fr' ? 'Mes parties' : 'My games',
      }),
    ).toBeTruthy()
    await flushAsync()
    expect(view.container.textContent).toContain(labels.unavailable)

    const savedButton = view.container.querySelector(
      `[data-saved-id="${matchId}"]`,
    )
    expect(view.controller.activate(savedButton)).toBe(true)
    await flushAsync()
    expect(
      screen.getByRole('heading', {
        name: language === 'fr' ? 'Mes parties' : 'My games',
      }),
    ).toBeTruthy()

    const legacyButton = view.container.querySelector(
      `[data-saved-id="${secondMatchId}"]`,
    )
    view.controller.activate(legacyButton)
    await flushAsync()
    const forgetButton = buttonByText(view.container, labels.forget)
    view.controller.activate(forgetButton)
    expect(view.container.textContent).toContain(labels.removed)

    expect(view.controller.back()).toBe(true)
    expect(view.controller.back()).toBe(false)
    view.controller.dispose()
  },
)

it('keeps the active game’s alert state when a previous game responds late', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify([
      {
        matchId,
        endpoint: defaultEndpoint,
        token: shortCode,
        name: 'First game',
      },
      {
        matchId: secondMatchId,
        endpoint: defaultPool,
        token: legacyCode,
        name: 'Second game',
      },
    ]),
  )
  const previousStatus = Promise.withResolvers()
  const fetchMock = vi.fn((url) => {
    const request = new URL(url)
    if (request.searchParams.get('alerts') !== '1') {
      return Promise.resolve(jsonResponse({}, 404))
    }
    return request.hostname === new URL(defaultEndpoint).hostname
      ? previousStatus.promise
      : Promise.resolve(
          jsonResponse({ matchId: secondMatchId, alertsEnabled: false }),
        )
  })
  vi.stubGlobal('fetch', fetchMock)

  const view = mountHosted({ language: 'en', requested: matchId })
  await flushAsync()
  const alerts = buttonByText(view.container, 'Turn alerts')
  expect(alerts.hasAttribute('aria-checked')).toBe(false)
  expect(view.controller.back()).toBe(true)
  const secondGame = view.container.querySelector(
    `[data-saved-id="${secondMatchId}"]`,
  )
  expect(view.controller.activate(secondGame)).toBe(true)
  await flushAsync()
  expect(alerts.getAttribute('aria-checked')).toBe('false')

  previousStatus.resolve(jsonResponse({ matchId, alertsEnabled: true }))
  await flushAsync()
  expect(alerts.getAttribute('aria-checked')).toBe('false')
  expect(screen.queryByRole('heading', { name: 'My games' })).toBeNull()
  expect(view.container.textContent).toContain('Second game')
  view.controller.dispose()
})

it.each([
  {
    language: 'en',
    presence: '0/2 players connected · 1 AI',
    remove: 'Delete game from server',
    finalResponse: new Response(null, { status: 204 }),
    outcomes: [
      'A player is connected. The game has been kept.',
      'Only the creator can delete this game.',
      'The game could not be deleted. Try again.',
      'Could not confirm deletion. Try again.',
      'Game deleted from server.',
    ],
  },
  {
    language: 'fr',
    presence: '0/2 joueurs connectés · 1 ordinateur',
    remove: 'Supprimer la partie du serveur',
    finalResponse: jsonResponse({ error: 'match-not-found' }, 404),
    outcomes: [
      'Un joueur est connecté. La partie a été conservée.',
      'Seul le créateur peut supprimer cette partie.',
      'La suppression n’a pas abouti. Réessaie.',
      'Impossible de confirmer la suppression. Réessaie.',
      'Partie supprimée du serveur.',
    ],
  },
])(
  'updates the local seat only after confirmed server deletion in $language',
  verifyServerDeletion,
)

async function verifyServerDeletion({
  language,
  presence,
  remove,
  outcomes,
  finalResponse,
}) {
  const savedSeat = {
    endpoint: defaultPool,
    matchId,
    token: shortCode,
    players: 2,
  }
  localStorage.setItem(storageKey, JSON.stringify(savedSeat))
  const deleteResponses = [
    () => Promise.resolve(jsonResponse({ error: 'players-connected' }, 409)),
    () => Promise.resolve(jsonResponse({}, 403)),
    () => Promise.resolve(jsonResponse({}, 500)),
    () => Promise.reject(new Error('offline')),
    () => Promise.resolve(finalResponse),
  ]
  let deleteIndex = 0
  const fetchMock = vi.fn((url, options = {}) => {
    if (options.method === 'DELETE') {
      return deleteResponses[deleteIndex++]()
    }
    if (String(url).includes('preview=1')) {
      return Promise.resolve(
        jsonResponse({
          matchId,
          players: 2,
          connectedPlayers: 0,
          computerPlayers: 1,
          canDelete: true,
          isHost: true,
        }),
      )
    }
    return Promise.resolve(jsonResponse({ matchId, alertsEnabled: false }))
  })
  vi.stubGlobal('fetch', fetchMock)

  const view = mountHosted({ language, requested: matchId })
  await flushAsync()
  expect(view.container.textContent).toContain(presence)

  const removeButton = buttonByText(view.container, remove)
  expect(removeButton).toBeTruthy()
  expect(removeButton.disabled).toBe(false)
  const cancelButton = view.container.querySelector('[data-delete-cancel]')
  const confirmButton = view.container.querySelector('[data-delete-confirm]')
  const dialog = view.container.querySelector('.hosted-delete-dialog')

  view.controller.activate(removeButton)
  expect(dialog.hasAttribute('open')).toBe(true)
  view.controller.activate(cancelButton)
  expect(dialog.hasAttribute('open')).toBe(false)

  for (const [index, expected] of outcomes.entries()) {
    view.controller.activate(removeButton)
    view.controller.activate(confirmButton)
    view.controller.activate(confirmButton)
    expect(dialog.getAttribute('aria-busy')).toBe('true')
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    await flushAsync()
    expect(view.container.textContent).toContain(expected)
    expect(deleteIndex).toBe(index + 1)
    const savedSeats = JSON.parse(localStorage.getItem(storageKey))
    expect(savedSeats).toEqual(index < outcomes.length - 1 ? savedSeat : [])
  }

  expect(view.controller.activate(document.createElement('button'))).toBe(false)
  view.controller.dispose()
}
