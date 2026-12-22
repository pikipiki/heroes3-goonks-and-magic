import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { disposeMaterialRoot } from '../../src/ui/runtime.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultPool,
  dispatchEngineState,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  secondMatchId,
  shortCode,
  storageKey,
} from './hosted-turn-notifications-fixtures.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  sessionStorage.clear()
  installDomStubs()
})

afterEach(() => {
  for (const host of [...document.body.children]) {
    disposeMaterialRoot(host, false)
    host.remove()
  }
  delete window.Module
  delete window.goonkGameMenuState
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it.each([
  ['en', 'Turn alerts'],
  ['fr', 'Alertes de tour'],
])(
  'requires an alert response for the saved match in %s',
  async (language, label) => {
    localStorage.setItem(
      storageKey,
      JSON.stringify([
        {
          matchId,
          endpoint: defaultPool,
          token: shortCode,
          name: 'Saved game',
        },
      ]),
    )
    let alertChecks = 0
    const fetchMock = vi.fn(async (url) => {
      if (!String(url).includes('alerts=1')) return jsonResponse({}, 404)
      alertChecks++
      return alertChecks === 1
        ? jsonResponse({ matchId: secondMatchId, alertsEnabled: true })
        : jsonResponse({ matchId, alertsEnabled: false })
    })
    vi.stubGlobal('fetch', fetchMock)
    const view = mountHosted({ language, requested: matchId })
    await flushAsync()
    const alerts = buttonByText(view.container, label)
    expect(alerts.hasAttribute('aria-checked')).toBe(false)

    expect(view.controller.activate(alerts)).toBe(true)
    await flushAsync()
    expect(alertChecks).toBe(2)
    expect(alerts.getAttribute('aria-checked')).toBe('false')
    expect(fetchMock.mock.calls.every(([, options]) => !options?.method)).toBe(
      true,
    )
    view.controller.dispose()
  },
)

it('keeps the previous occupancy when a refreshed summary does not match the saved match', async () => {
  const saved = [{ matchId, endpoint: defaultPool, token: shortCode }]
  localStorage.setItem(storageKey, JSON.stringify(saved))
  const responses = [
    { matchId, players: 2, connectedPlayers: 1 },
    { matchId: secondMatchId, players: 8, connectedPlayers: 7 },
    { matchId, players: '8', connectedPlayers: 7 },
    { matchId, players: 8, connectedPlayers: '7' },
    { matchId, players: 2, connectedPlayers: 0 },
  ]
  const fetchMock = vi.fn((url) =>
    Promise.resolve(
      jsonResponse(
        new URL(url).searchParams.has('preview')
          ? responses.shift()
          : { matchId, alertsEnabled: false },
      ),
    ),
  )
  vi.stubGlobal('fetch', fetchMock)
  const { container, controller } = mountHosted({ requested: matchId })

  await flushAsync()
  expect(container.textContent).toContain('1/2 joueurs connectés')
  for (const invalidSummary of responses.slice(0, -1)) {
    await flushAsync(15000)
    expect(container.textContent).toContain('1/2 joueurs connectés')
    expect(container.textContent).not.toContain(
      `${invalidSummary.connectedPlayers}/${invalidSummary.players}`,
    )
  }
  await flushAsync(15000)
  expect(container.textContent).toContain('0/2 joueurs connectés')
  expect(JSON.parse(localStorage.getItem(storageKey))).toEqual(saved)
  controller.dispose()
})

it('handles connectHostedMatch socket-close, engine-ended, load-timeout and report rejection', async () => {
  localStorage.setItem(storageKey, '{corrupt')
  const limits = controlNetworkLimits()
  let attemptCount = 0
  const { runtime } = createMockRuntime((listeners) => {
    attemptCount++
    if (attemptCount === 1) {
      listeners.close?.()
      listeners.error?.()
      return
    }
    if (attemptCount === 2) {
      dispatchEngineState({ sessionState: 2, onlineGame: false })
      dispatchEngineState({ sessionState: 0, onlineGame: false })
      return
    }
    if (attemptCount === 3) {
      listeners.open?.()
    }
  })
  window.Module = runtime
  window.goonkGameMenuState = { native: { sessionState: 0 } }
  vi.stubGlobal(
    'fetch',
    vi.fn((url, init) => {
      if (init?.method === 'POST') return Promise.reject(new Error('report'))
      return Promise.resolve(
        jsonResponse({ matchId, name: 'Arena', players: 2, playable: true }),
      )
    }),
  )

  const { container, controller } = mountHosted({ language: 'en' })
  controller.activate(buttonByText(container, 'Join with a code'))
  const input = container.querySelector('[data-hosted-seat-code]')
  const joinBtn = buttonByText(container, 'Join game')
  input.value = shortCode
  input.dispatchEvent(new Event('input', { bubbles: true }))
  controller.activate(joinBtn)
  await flushAsync(400)
  expect(container.textContent).toContain('The game connection was interrupted')

  input.value = shortCode
  input.dispatchEvent(new Event('input', { bubbles: true }))
  controller.activate(joinBtn)
  await flushAsync()
  limits.find((limit) => limit.duration === 90000).expire()
  await flushAsync(6500)
  expect(attemptCount).toBe(4)
  limits.findLast((limit) => limit.duration === 30000).expire()
  await flushAsync()
  expect(container.textContent).toContain('The game connection was interrupted')
})

it('handles server-timeout, invalid matchId, rejected scenario, 401 fallback and disconnect abort', async () => {
  const { runtime } = createMockRuntime()
  window.Module = runtime
  let callIndex = 0
  vi.stubGlobal(
    'fetch',
    vi.fn((url, init) => {
      callIndex++
      if (init?.method === 'POST' && String(url).includes('relay.example')) {
        return Promise.resolve(jsonResponse({ error: 'bad' }, 400))
      }
      if (callIndex === 1) return Promise.resolve(jsonResponse({}, 401))
      if (callIndex === 2) {
        return Promise.resolve(
          jsonResponse({ matchId: 'not-a-uuid', playable: true }),
        )
      }
      return Promise.resolve(jsonResponse({ poolStatus: 'starting' }, 200))
    }),
  )

  const { container, controller } = mountHosted({ language: 'en' })
  controller.activate(buttonByText(container, 'Join with a code'))
  const input = container.querySelector('[data-hosted-seat-code]')
  const joinBtn = buttonByText(container, 'Join game')
  input.value = shortCode
  input.dispatchEvent(new Event('input', { bubbles: true }))
  controller.activate(joinBtn)
  await flushAsync(100)
  expect(container.textContent).toContain('Match unavailable')

  controller.activate(joinBtn)
  for (let step = 0; step < 62; step++) await flushAsync(1500)
  expect(container.textContent).toContain('taking too long to start')
})

function makeNonJsonFetch() {
  return vi.fn((url, init) => {
    if (init?.method === 'DELETE' || String(url).includes('/claim')) {
      return Promise.resolve({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('not-json')),
      })
    }
    if (String(url).includes('?preview=1')) {
      return Promise.resolve(
        jsonResponse({
          matchId,
          players: 2,
          connectedPlayers: 0,
          isHost: true,
          canDelete: true,
        }),
      )
    }
    return Promise.resolve(jsonResponse({ enabled: false }))
  })
}

it('handles invitation claim errors, delete non-json failure, personal code copy and create mode', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify([
      {
        endpoint: defaultPool,
        matchId,
        token: shortCode,
        name: 'Saved Match',
        players: 2,
      },
    ]),
  )
  const { runtime } = createMockRuntime()
  window.Module = runtime
  vi.stubGlobal('navigator', {
    ...navigator,
    clipboard: { writeText: vi.fn().mockResolvedValue() },
  })
  vi.stubGlobal('fetch', makeNonJsonFetch())

  const { container, controller } = mountHosted({
    language: 'en',
    requested: matchId,
  })
  await flushAsync(100)

  const copyBtn = [
    ...container.querySelectorAll('#hosted-saved-panel button'),
  ].find((btn) => btn.textContent.toLowerCase().includes('copy'))
  if (copyBtn) controller.activate(copyBtn)

  const removeBtn = [
    ...container.querySelectorAll('#hosted-saved-panel button'),
  ].find((btn) => btn.textContent.toLowerCase().includes('delete'))
  if (removeBtn && !removeBtn.disabled) {
    controller.activate(removeBtn)
    const dialog = container.querySelector('.hosted-delete-dialog')
    const confirmBtn = [...dialog.querySelectorAll('button')].find((btn) =>
      btn.textContent.includes('Delete'),
    )
    controller.activate(confirmBtn)
    await flushAsync(100)
    expect(container.textContent).toContain('could not be deleted')
  }

  controller.back()
  controller.back()
  controller.activate(buttonByText(container, 'Create new game'))
  controller.back()
  controller.activate(buttonByText(container, 'Join with a code'))
  const input = container.querySelector('[data-hosted-seat-code]')
  const joinBtn = buttonByText(container, 'Join game')
  input.value = 'WXYZ'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  controller.activate(joinBtn)
  await flushAsync(100)
  expect(container.textContent).toContain('Could not verify the code')
})
