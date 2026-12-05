import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mountHostedMatchCreation } from '../../web/hosted-match-create.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

class QuietImage {
  decode() {
    return Promise.reject(new Error('offline'))
  }
}

const castle = { id: 0, key: 'core:castle', name: 'Castle' }
const goonk = { id: 9, key: 'goonk:goonk', name: 'Goonk' }

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(payload),
  }
}

function sampleScenarios(total = 2) {
  return [
    {
      id: `alpha-${total}`,
      name: `Alpha ${total}`,
      width: 72,
      height: 72,
      castles: [[castle]],
    },
    {
      id: `beta-${total}`,
      name: `Beta ${total}`,
      width: 36,
      castles: [
        [castle, goonk],
        [castle, goonk],
      ],
      seats: [
        { color: 0, human: true, computer: true },
        { color: 1, human: true, computer: true },
      ],
    },
  ]
}

function mountCreation({
  french = false,
  endpoint = 'https://relay.example',
  onCreated = vi.fn(),
  onLaunch = vi.fn().mockResolvedValue(undefined),
} = {}) {
  const root = document.createElement('section')
  const open = document.createElement('button')
  document.body.append(root, open)
  const activate = mountHostedMatchCreation(
    root,
    open,
    endpoint,
    french,
    onCreated,
    onLaunch,
  )
  return { root, open, activate, onCreated, onLaunch }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Image', QuietImage)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

async function flushAsync(milliseconds = 50) {
  await vi.advanceTimersByTimeAsync(milliseconds)
  await Promise.resolve()
  await Promise.resolve()
}

it('skips mounting without endpoint', () => {
  const view = mountCreation({ endpoint: '' })
  expect(view.activate).toBeUndefined()
  expect(view.root.childElementCount).toBe(0)
})

it('handles loading, timers, retries and error states', async () => {
  let resolveFirst
  const fetchMock = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve
        }),
    )
    .mockResolvedValueOnce(
      jsonResponse({
        scenarios: sampleScenarios(4),
        turnMinutes: [0, 0.5, 2],
      }),
    )
    .mockResolvedValueOnce(jsonResponse({ scenarios: 'bad' }))
    .mockResolvedValueOnce(jsonResponse({}, 500))
    .mockResolvedValueOnce(jsonResponse({ scenarios: [] }))
  vi.stubGlobal('fetch', fetchMock)

  const view = mountCreation()
  expect(view.root.querySelector('[data-create-loading]')).toBeNull()
  expect(view.activate(document.createElement('button'))).toBe(false)
  expect(view.activate(view.open)).toBe(true)
  expect(view.activate(view.open)).toBe(true)
  await vi.advanceTimersByTimeAsync(5000)
  const loader = view.root.querySelector('[data-create-loading]')
  expect(loader.textContent).toBe('Waiting for the dedicated server…')

  resolveFirst(
    jsonResponse({
      scenarios: sampleScenarios(2),
      turnMinutes: [0, 0.5, 2],
    }),
  )
  await flushAsync()
  expect(loader.isConnected).toBe(false)
  expect(view.root.querySelector('[data-create-map-name]').textContent).toBe(
    'Beta 2',
  )
  const timer = view.root.querySelector('[data-create-timer]')
  expect([...timer.options].map((option) => option.textContent)).toEqual([
    'No timer',
    '30 s',
    '2 min',
  ])
  timer.value = '2'

  const players = view.root.querySelector('[data-create-players]')
  players.value = '4'
  players.dispatchEvent(new Event('change'))
  await flushAsync()
  expect(timer.value).toBe('2')

  players.value = '3'
  players.dispatchEvent(new Event('change'))
  await flushAsync()
  expect(view.root.querySelector('[data-create-status]').textContent).toBe(
    'Could not load the scenario list.',
  )
  const findRetry = () => view.root.querySelector('[data-create-match="retry"]')
  const retry = findRetry()
  expect(retry.isConnected).toBe(true)

  view.activate(retry)
  expect(retry.isConnected).toBe(false)
  expect(view.activate(retry)).toBe(false)
  await flushAsync()
  expect(view.root.querySelector('[data-create-status]').textContent).toBe(
    'Could not load the scenario list.',
  )

  view.activate(findRetry())
  await flushAsync()
  expect(findRetry()).toBeNull()
  expect(view.root.querySelector('[data-create-status]').textContent).toBe(
    'No compatible scenario for this player count.',
  )
  expect(view.activate(view.open)).toBe(true)
})

it('opens map picker, filters compositions, handles partial failures and delegates castles', async () => {
  const pendingThree = {}
  const fetchMock = vi.fn((url) => {
    const query = String(url)
    if (query.includes('players=2')) {
      return Promise.resolve(
        jsonResponse({ scenarios: sampleScenarios(2), turnMinutes: [0, 1] }),
      )
    }
    if (query.includes('players=3')) {
      return new Promise((resolve) => {
        pendingThree.resolve = resolve
      })
    }
    if (query.includes('players=4')) {
      return Promise.resolve(jsonResponse({}, 500))
    }
    return Promise.resolve(jsonResponse({ scenarios: [] }))
  })
  vi.stubGlobal('fetch', fetchMock)

  const view = mountCreation({ french: true })
  view.activate(view.open)
  await flushAsync()

  const castleSeat = view.root.querySelector('[data-castle-seat="0"]')
  expect(view.activate(castleSeat)).toBe(true)
  view.root.querySelector('#hosted-castle-picker').close()

  const mapButton = view.root.querySelector('[data-create-map]')
  const picker = view.root.querySelector('#hosted-map-picker')
  const focusSpy = vi.spyOn(mapButton, 'focus')
  expect(picker.querySelector('[data-picker-loading]')).toBeNull()
  view.activate(mapButton)
  expect(picker.open).toBe(true)
  view.activate(mapButton)
  expect(view.root.querySelector('[data-picker-loading]').textContent).toBe(
    'Chargement des autres cartes…',
  )

  pendingThree.resolve(jsonResponse({ scenarios: sampleScenarios(3) }))
  await flushAsync()
  expect(view.root.querySelector('[data-picker-loading]').textContent).toBe(
    'Certaines cartes n’ont pas pu être chargées.',
  )

  const humanFilter = picker.querySelector('[data-filter="humans"]')
  humanFilter.value = '1'
  humanFilter.dispatchEvent(new Event('change'))
  const choiceThree = picker.querySelector('[data-choice-value="beta-3"]')
  view.activate(choiceThree)
  expect(picker.open).toBe(false)
  picker.dispatchEvent(new Event('close'))
  expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true })
  expect(view.root.querySelector('[data-create-players]').value).toBe('3')
  expect(
    view.root.querySelector('[data-create-roster-count]').textContent,
  ).toContain('1')

  view.activate(mapButton)
  const resetButton = picker.querySelector('[data-filter-reset]')
  expect(resetButton?.hasAttribute('data-native-click')).toBe(true)
  view.activate(resetButton)
  const sameChoice = picker.querySelector('[data-choice-value="beta-3"]')
  view.activate(sameChoice)
  expect(picker.open).toBe(false)

  view.activate(mapButton)
  const missingChoice = document.createElement('button')
  missingChoice.dataset.choiceValue = 'unknown'
  missingChoice.dataset.totalPlayers = '99'
  picker.append(missingChoice)
  view.activate(missingChoice)
  expect(picker.open).toBe(false)

  view.activate(mapButton)
  const closeButton = picker.querySelector('[data-picker-close]')
  view.activate(closeButton)
  expect(picker.open).toBe(false)
})

it('handles 503 server wake wait and picker closing before background catalogues settle', async () => {
  let remainingTwoFailures = 2
  let firstFour = true
  let resolveSlow
  const fetchMock = vi.fn((url) => {
    const query = String(url)
    if (query.includes('players=2') && remainingTwoFailures > 0) {
      remainingTwoFailures -= 1
      return Promise.resolve(jsonResponse({}, 503))
    }
    if (query.includes('players=2')) {
      return Promise.resolve(
        jsonResponse({
          scenarios: [
            {
              id: 'solo-map',
              name: 'Solo Map',
              width: 36,
              castles: [[castle]],
            },
          ],
        }),
      )
    }
    if (query.includes('players=3')) {
      return new Promise((resolve) => {
        resolveSlow = resolve
      })
    }
    if (query.includes('players=4') && firstFour) {
      firstFour = false
      return Promise.resolve(jsonResponse({}, 503))
    }
    return Promise.resolve(jsonResponse({ scenarios: [] }))
  })
  vi.stubGlobal('fetch', fetchMock)

  const view = mountCreation()
  view.activate(view.open)
  await flushAsync(100)
  expect(view.root.querySelector('[data-create-loading]').textContent).toBe(
    'Waiting for the dedicated server…',
  )
  await flushAsync(5000)
  expect(view.root.querySelector('[data-create-map-name]').textContent).toBe(
    'Solo Map',
  )

  const mapButton = view.root.querySelector('[data-create-map]')
  const picker = view.root.querySelector('#hosted-map-picker')
  view.activate(mapButton)
  picker.close()
  const players = view.root.querySelector('[data-create-players]')
  players.value = '3'
  players.dispatchEvent(new Event('change'))
  await flushAsync(1000)
  resolveSlow(jsonResponse({ scenarios: sampleScenarios(3) }))
  await flushAsync(1000)
  expect(picker.open).toBe(false)
  expect(view.root.querySelector('[data-picker-loading]')).toBeNull()

  view.activate(mapButton)
  await flushAsync()
  expect(view.root.querySelector('[data-picker-loading]')).toBeNull()
})
