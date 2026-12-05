import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultEndpoint,
  defaultPool,
  dispatchEngineState,
  flushAsync,
  installDomStubs,
  jsonResponse,
  legacyCode,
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
  delete window.goonkGameMenuState
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it.each([
  {
    language: 'fr',
    joinLabel: 'Rejoindre avec un code',
    startLabel: 'Lancer avec ce scénario',
    invalidCode: 'quatre lettres',
    matchNumber: 'Ceci est le numéro de la partie.',
    engineLoading: 'Le jeu se charge encore',
    mapChoice: 'Choisis la carte',
    starting: 'Le serveur démarre le scénario',
    statuses: [
      'L’hôte doit choisir un scénario.',
      'Le serveur prépare la partie.',
      'Une autre partie utilise le serveur.',
      'Partie indisponible.',
    ],
  },
  {
    language: 'en',
    joinLabel: 'Join with a code',
    startLabel: 'Start with this scenario',
    invalidCode: 'four-letter invitation code',
    matchNumber: 'This is the match number.',
    engineLoading: 'The game is still loading',
    mapChoice: 'Choose the map for the server to start.',
    starting: 'The server is starting the scenario.',
    statuses: [
      'The host must choose a scenario.',
      'The server is preparing the match.',
      'Another match is using the server.',
      'Match unavailable.',
    ],
  },
])(
  'gates the native connection on hosted match readiness in $language',
  async (scenario) => {
    const responses = [
      jsonResponse({
        matchId,
        playable: false,
        scenarioStatus: 'choose',
        scenarios: [{ id: 's1', name: 'Map 1' }],
      }),
      jsonResponse({ error: 'scenario-unavailable' }, 400),
      jsonResponse({ ok: true }),
      jsonResponse({ matchId, playable: false, scenarioStatus: 'choose' }),
      jsonResponse({ matchId, playable: false, scenarioStatus: 'preparing' }),
      jsonResponse({ matchId, playable: false, poolStatus: 'busy' }),
      jsonResponse({ matchId, playable: false }),
    ]
    let callIndex = 0
    const fetchMock = vi.fn((url, options = {}) => {
      if (options.method === 'POST' && String(url).includes('attempt=')) {
        return Promise.resolve(jsonResponse({ ok: true }))
      }
      return Promise.resolve(responses[callIndex++] ?? jsonResponse({}, 404))
    })
    vi.stubGlobal('fetch', fetchMock)

    const view = mountHosted({ language: scenario.language })
    view.controller.activate(buttonByText(view.container, scenario.joinLabel))
    const joinButton = view.container.querySelector('[data-hosted-play]')
    view.controller.activate(joinButton)
    expect(view.container.textContent).toContain(scenario.invalidCode)

    const input = view.container.querySelector('[data-hosted-seat-code]')
    input.value = '#abcdef'
    input.dispatchEvent(new Event('input'))
    view.controller.activate(joinButton)
    expect(view.container.textContent).toContain(scenario.matchNumber)
    expect(fetchMock).not.toHaveBeenCalled()

    input.value = shortCode
    input.dispatchEvent(new Event('input'))
    view.controller.activate(joinButton)
    expect(view.container.textContent).toContain(scenario.engineLoading)

    const { runtime } = createMockRuntime()
    window.Module = runtime

    view.controller.activate(joinButton)
    await flushAsync()
    expect(view.container.textContent).toContain(scenario.mapChoice)

    const startButton = buttonByText(view.container, scenario.startLabel)
    view.controller.activate(startButton)
    await flushAsync()
    expect(view.container.textContent).toContain(scenario.statuses.at(-1))
    expect(startButton.hidden).toBe(false)
    expect(startButton.disabled).toBe(false)

    view.controller.activate(startButton)
    await flushAsync()
    expect(view.container.textContent).toContain(scenario.starting)

    for (const expected of scenario.statuses) {
      view.controller.activate(joinButton)
      await flushAsync()
      expect(view.container.textContent).toContain(expected)
    }

    expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
    view.controller.dispose()
  },
)

it('waits for the pilot scenario to start before opening a native connection', async () => {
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
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = legacyCode
  input.dispatchEvent(new Event('input'))
  controller.activate(container.querySelector('[data-hosted-play]'))
  await flushAsync()

  const start = buttonByText(container, 'Start with this scenario')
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

  readiness.resolve(jsonResponse({}, 202))
  await flushAsync()
  expect(start.hidden).toBe(true)
  expect(container.textContent).toContain(
    'The server is starting the scenario.',
  )
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()
  controller.dispose()
})

it('cancels the alert lookup before polling readiness and retrying a socket failure', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      endpoint: defaultPool,
      matchId,
      token: shortCode,
      name: 'Hosted Match',
      players: 2,
    }),
  )
  let readinessCalls = 0
  let alertSignal
  const alertLookup = Promise.withResolvers()
  const fetchMock = vi.fn((url, options = {}) => {
    const query = String(url)
    if (options.method === 'POST') return Promise.resolve(jsonResponse({}))
    if (query.includes('preview=1'))
      return Promise.resolve(jsonResponse({}, 500))
    if (query.includes('alerts=1')) {
      alertSignal = options.signal
      alertSignal.addEventListener(
        'abort',
        () => alertLookup.reject(alertSignal.reason),
        { once: true },
      )
      return alertLookup.promise
    }
    expect(alertSignal?.aborted).toBe(true)
    readinessCalls++
    if (readinessCalls === 1) {
      return Promise.resolve(jsonResponse({ poolStatus: 'starting' }))
    }
    return Promise.resolve(
      jsonResponse({
        matchId,
        name: 'Hosted Match',
        players: 2,
        playable: true,
      }),
    )
  })
  vi.stubGlobal('fetch', fetchMock)

  let attempts = 0
  const { runtime } = createMockRuntime((listeners) => {
    attempts++
    if (attempts === 1) {
      dispatchEngineState({ sessionState: 2 })
      listeners.error?.()
      dispatchEngineState({ sessionState: 0 })
      return
    }
    listeners.open?.()
    dispatchEngineState({ sessionState: 5 })
    dispatchEngineState({ sessionState: 6, onlineGame: true })
  })
  window.Module = runtime

  const onJoining = vi.fn()
  const view = mountHosted({ language: 'en', requested: matchId, onJoining })
  await flushAsync()
  expect(alertSignal?.aborted).toBe(false)
  const resumeButton = buttonByText(view.container, 'Resume match')
  view.controller.activate(resumeButton)
  await flushAsync(2000)

  expect(attempts).toBe(2)
  expect(onJoining).toHaveBeenCalledOnce()
  expect(location.search).toContain(`match=${matchId}`)
  view.controller.dispose()
})

it('handles expired remembered seat, startup timeout and interrupted connection', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      endpoint: defaultPool,
      matchId,
      token: shortCode,
      name: 'Old Match',
    }),
  )
  const fetchMock = vi.fn((url, options = {}) => {
    const query = String(url)
    if (options.method === 'POST') return Promise.resolve(jsonResponse({}))
    if (query.includes('preview=1') || query.includes('alerts=1')) {
      return Promise.resolve(jsonResponse({}, 500))
    }
    return Promise.resolve(jsonResponse({}, 401))
  })
  vi.stubGlobal('fetch', fetchMock)
  const { runtime } = createMockRuntime(() => {
    throw new Error('wasm-error')
  })
  window.Module = runtime

  const view = mountHosted({ language: 'en', requested: matchId })
  await flushAsync()
  view.controller.activate(buttonByText(view.container, 'Resume match'))
  await flushAsync()
  expect(view.container.textContent).toContain('This access has expired.')

  fetchMock.mockImplementation((url, options = {}) => {
    if (options.method === 'POST') return Promise.resolve(jsonResponse({}))
    return Promise.resolve(
      jsonResponse({
        matchId,
        name: 'Broken',
        players: 2,
        playable: true,
      }),
    )
  })
  view.controller.activate(buttonByText(view.container, 'Join with a code'))
  const input = view.container.querySelector('[data-hosted-seat-code]')
  input.value = shortCode
  input.dispatchEvent(new Event('input'))
  dispatchEngineState({ sessionState: 2 })
  view.controller.activate(view.container.querySelector('[data-hosted-play]'))
  await flushAsync(6500)
  expect(view.container.textContent).toContain(
    'The game connection was interrupted.',
  )
  view.controller.dispose()
})
