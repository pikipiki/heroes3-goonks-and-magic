import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultEndpoint,
  defaultPool,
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

function findScenarioSelect(container) {
  return [...container.querySelectorAll('label')]
    .find((label) => label.textContent.startsWith('Hosted match scenario'))
    ?.querySelector('select')
}

async function prepareScenario() {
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
  const scenarioSelect = () => findScenarioSelect(container)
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

  return {
    container,
    controller,
    start,
    scenarioSelect,
    input,
    readiness,
    runtime,
    onJoining,
  }
}

it.each([
  { receiptTop: 290, expectedScroll: 50 },
  { receiptTop: 230, expectedScroll: 0 },
])(
  'waits for the pilot scenario and reveals the receipt at $receiptTop px',
  async ({ receiptTop, expectedScroll }) => {
    const {
      container,
      controller,
      start,
      scenarioSelect,
      input,
      readiness,
      runtime,
      onJoining,
    } = await prepareScenario()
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

it.each([
  [
    'the player changes the seat code',
    ({ input }) => {
      input.value = ''
      input.dispatchEvent(new Event('input'))
    },
  ],
  ['the menu is disposed', ({ controller }) => controller.dispose()],
  ['the menu is detached', ({ container }) => container.remove()],
])('abandons receipt scrolling when %s', async (_label, invalidateReceipt) => {
  const menu = await prepareScenario()
  const status = menu.start.nextElementSibling
  const viewBounds = vi
    .spyOn(menu.container, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 320, 280))
  const receiptBounds = vi
    .spyOn(status, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 290, 320, 40))
  const frames = []
  vi.stubGlobal('requestAnimationFrame', (callback) => frames.push(callback))

  menu.readiness.resolve(jsonResponse({}, 202))
  await flushAsync()
  expect(status.textContent).toContain('The server is starting the scenario.')
  expect(frames.length).toBeGreaterThan(0)
  invalidateReceipt(menu)
  viewBounds.mockClear()
  receiptBounds.mockClear()
  for (const frame of frames.splice(0)) frame(performance.now())

  expect(menu.container.scrollTop).toBe(0)
  expect(viewBounds).not.toHaveBeenCalled()
  expect(receiptBounds).not.toHaveBeenCalled()
  menu.controller.dispose()
})

it('refreshes the available scenarios and starts the new selection only once', async () => {
  const firstScenario = { id: 'scenario-one', name: 'The King and Queen' }
  const replacement = { id: 'scenario-two', name: 'A New Beginning' }
  const scenariosFor = (scenario) =>
    jsonResponse({
      matchId,
      playable: false,
      scenarioStatus: 'choose',
      scenarios: [scenario],
    })
  const launch = Promise.withResolvers()
  const fetchMatch = vi
    .fn()
    .mockResolvedValueOnce(scenariosFor(firstScenario))
    .mockResolvedValueOnce(scenariosFor(replacement))
    .mockReturnValueOnce(launch.promise)
  vi.stubGlobal('fetch', fetchMatch)
  const { runtime } = createMockRuntime()
  window.Module = runtime
  const { container, controller, onJoining } = mountHosted({ language: 'en' })
  controller.activate(buttonByText(container, 'Join with a code'))
  const input = container.querySelector('[data-hosted-seat-code]')
  input.value = legacyCode
  input.dispatchEvent(new Event('input'))
  const join = container.querySelector('[data-hosted-play]')
  controller.activate(join)
  await flushAsync()

  const start = buttonByText(container, 'Start with this scenario')
  const select = findScenarioSelect(container)
  expect(select.value).toBe(firstScenario.id)
  controller.activate(join)
  await flushAsync()
  expect(findScenarioSelect(container)).toBe(select)
  expect([...select.options].map((option) => option.value)).toEqual([
    replacement.id,
  ])
  expect(select.value).toBe(replacement.id)

  controller.activate(start)
  controller.activate(start)
  await flushAsync()
  expect(fetchMatch).toHaveBeenCalledTimes(3)
  expect(fetchMatch).toHaveBeenLastCalledWith(
    defaultEndpoint,
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ scenario: replacement.id }),
    }),
  )
  launch.resolve(jsonResponse({}, 202))
  await flushAsync()
  expect(start.isConnected).toBe(false)
  expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
  expect(onJoining).not.toHaveBeenCalled()
  controller.dispose()
})

it('starts the requested scenario using the saved seat and its relay', async () => {
  const scenario = { id: 'scenario-one', name: 'The King and Queen' }
  localStorage.setItem(
    storageKey,
    JSON.stringify({ endpoint: defaultPool, matchId, token: shortCode }),
  )
  const scenarioRequests = []
  const fetchMatch = vi.fn(async (url, options) => {
    const request = new URL(url)
    if (request.searchParams.has('preview')) {
      return jsonResponse({ matchId, players: 2, connectedPlayers: 0 })
    }
    if (request.searchParams.has('alerts')) {
      return jsonResponse({ matchId, alertsEnabled: false })
    }
    if (options.method === 'POST' && options.body) {
      scenarioRequests.push({
        endpoint: request.href,
        authorization: options.headers.Authorization,
        input: JSON.parse(options.body),
      })
      return jsonResponse({}, 202)
    }
    if (options.method === 'POST') return jsonResponse({})
    return jsonResponse({
      matchId,
      playable: false,
      scenarioStatus: 'choose',
      scenarios: [scenario],
    })
  })
  vi.stubGlobal('fetch', fetchMatch)
  const { runtime } = createMockRuntime()
  window.Module = runtime
  const { container, controller, onJoining } = mountHosted({
    language: 'en',
    requested: matchId,
  })

  try {
    controller.activate(buttonByText(container, 'Resume match'))
    await flushAsync()
    expect(screen.queryByLabelText('Invitation code')).toBeNull()
    const start = buttonByText(container, 'Start with this scenario')
    expect(findScenarioSelect(container).value).toBe(scenario.id)
    expect(start.isConnected).toBe(true)
    expect(start.disabled).toBe(false)

    controller.activate(start)
    await flushAsync()
    expect(start.isConnected).toBe(false)
    expect(scenarioRequests).toEqual([
      {
        endpoint: defaultPool,
        authorization: `Bearer ${shortCode}`,
        input: { scenario: scenario.id },
      },
    ])
    expect(container.textContent).toContain(
      'The server is starting the scenario.',
    )
    expect(runtime._vcmiJoinHostedMatch).not.toHaveBeenCalled()
    expect(onJoining).not.toHaveBeenCalled()

    controller.activate(buttonByText(container, 'Resume match'))
    await flushAsync()
    const nextStart = buttonByText(container, 'Start with this scenario')
    expect(nextStart.disabled).toBe(false)
    expect(controller.back()).toBe(true)
    expect(nextStart.isConnected).toBe(false)
  } finally {
    controller.dispose()
  }
})
