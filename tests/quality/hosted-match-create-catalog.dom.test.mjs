import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mountHostedMatchCreation } from '../../web/hosted-match-create.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceDialogClosed } from './browser-signal-fixtures.mjs'
import { flushAsync } from './hosted-turn-notifications-fixtures.mjs'
import { chooseOption, playerControls } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mjs'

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
    announceDialogClosed(this)
  }
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const mapButton = () =>
  screen.getByRole('button', {
    name: /(?:Browse maps|Parcourir les cartes) ›$/u,
    hidden: true,
  })

const chosenMap = (name) => within(mapButton()).getByText(name)

const playersField = () =>
  screen.getByRole('combobox', {
    name: /^(?:Total players|Nombre total de joueurs)/u,
  })

const mapsNotice = () =>
  screen.queryByText(
    /^(?:Loading more maps…|Some maps could not be loaded\.)$/u,
  )

const mapPicker = () =>
  screen.queryByRole('dialog', {
    name: /^(?:Adventure maps|Cartes d’aventure)$/u,
  })

const pickerButton = (name) => within(mapPicker()).getByRole('button', { name })

const retryButton = () =>
  screen.queryByRole('button', { name: 'Retry loading scenarios' })

async function choosePlayers(root, total) {
  await playerControls(root).user.selectOptions(playersField(), total)
  await flushAsync()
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

  const limits = controlNetworkLimits()
  const view = mountCreation()

  expect(screen.queryByText('Waiting for the dedicated server…')).toBeNull()
  expect(view.activate(document.createElement('button'))).toBe(false)
  expect(view.activate(view.open)).toBe(true)
  expect(view.activate(view.open)).toBe(true)

  await reachLimit(limits, 5000)

  const loader = screen.getByText('Waiting for the dedicated server…')

  resolveFirst(
    jsonResponse({
      scenarios: sampleScenarios(2),
      turnMinutes: [0, 0.5, 2],
    }),
  )
  await flushAsync()

  expect(loader.isConnected).toBe(false)
  expect(chosenMap('Beta 2').getAttribute('translate')).toBe('no')

  const timer = screen.getByRole('combobox', { name: /^Adventure turn/u })

  expect(
    within(timer)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['No timer', '30 s', '2 min'])

  await playerControls(view.root).user.selectOptions(timer, '2 min')

  await choosePlayers(view.root, '4')

  expect(timer.value).toBe('2')

  await choosePlayers(view.root, '3')

  expect(screen.getByText('Could not load the scenario list.')).toBeTruthy()

  const retry = retryButton()

  expect(retry.isConnected).toBe(true)

  view.activate(retry)

  expect(retry.isConnected).toBe(false)
  expect(view.activate(retry)).toBe(false)

  await flushAsync()

  expect(screen.getByText('Could not load the scenario list.')).toBeTruthy()

  view.activate(retryButton())
  await flushAsync()

  expect(retryButton()).toBeNull()
  expect(
    screen.getByText('No compatible scenario for this player count.'),
  ).toBeTruthy()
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

  const [castleSeat] = screen.getAllByRole('button', {
    name: /Choisir le château ›$/u,
  })

  expect(view.activate(castleSeat)).toBe(true)

  screen.getByRole('dialog', { name: /^Choisir le château · /u }).close()

  const opener = mapButton()
  const focusSpy = vi.spyOn(opener, 'focus')

  expect(screen.queryByText('Chargement des autres cartes…')).toBeNull()
  expect(mapPicker()).toBeNull()

  view.activate(opener)

  const picker = mapPicker()

  expect(picker.open).toBe(true)

  view.activate(opener)

  expect(screen.getByText('Chargement des autres cartes…')).toBeTruthy()

  pendingThree.resolve(jsonResponse({ scenarios: sampleScenarios(3) }))
  await flushAsync()

  expect(
    screen.getByText('Certaines cartes n’ont pas pu être chargées.'),
  ).toBeTruthy()

  await playerControls(picker).press(/^Filtres/u)
  await chooseOption(
    within(picker).getByRole('combobox', { name: 'Humains' }),
    '1',
  )
  view.activate(pickerButton(/Beta 3/u))

  expect(picker.open).toBe(false)

  await flushAsync()

  expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true })
  expect(document.activeElement).toBe(opener)
  expect(playersField().value).toBe('3')
  expect(screen.getByText(/^1 humain/u)).toBeTruthy()

  view.activate(opener)

  const resetButton = pickerButton('Réinitialiser')

  expect(resetButton.hasAttribute('data-native-click')).toBe(true)

  view.activate(resetButton)
  view.activate(pickerButton(/Beta 3/u))

  expect(picker.open).toBe(false)

  view.activate(opener)

  const missingChoice = document.createElement('button')

  missingChoice.dataset.choiceValue = 'unknown'
  missingChoice.dataset.totalPlayers = '99'
  picker.append(missingChoice)
  view.activate(missingChoice)

  expect(picker.open).toBe(false)

  view.activate(opener)
  view.activate(pickerButton(/^(?:Close|Fermer)/u))

  expect(picker.open).toBe(false)
})

it('handles 503 server wake wait and picker closing before background catalogues settle', async () => {
  const limits = controlNetworkLimits()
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
      const castles = [[castle]]
      const map = { id: 'solo-map', name: 'Solo Map', width: 36, castles }

      return Promise.resolve(jsonResponse({ scenarios: [map] }))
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

  expect(screen.getByText('Waiting for the dedicated server…')).toBeTruthy()

  await reachLimit(limits, 750, 1500)
  await flushAsync()

  expect(chosenMap('Solo Map')).toBeTruthy()

  view.activate(mapButton())

  const picker = mapPicker()

  picker.close()
  await choosePlayers(view.root, '3')
  await flushAsync(1000)
  resolveSlow(jsonResponse({ scenarios: sampleScenarios(3) }))
  await reachLimit(limits, 750)
  await flushAsync()

  expect(picker.open).toBe(false)
  expect(mapsNotice()).toBeNull()

  view.activate(mapButton())
  await flushAsync()

  expect(mapsNotice()).toBeNull()
})
