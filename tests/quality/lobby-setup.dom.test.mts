import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createLobbySetup } from '../../generated/web/lobby-setup.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mjs'

const CASTLE = { id: 0, name: 'Castle', key: 'core:castle' }
const RAMPART = { id: 1, name: 'Rampart', key: 'core:rampart' }
const RANDOM_MAP = { players: 2, humans: 1, size: 144, levels: 1 }
const PREPARATION_LIMIT = 30_000

const LOBBY = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  maps: [
    { index: 0, name: 'River' },
    { index: 4, name: 'Dragon Pass' },
  ],
  selectedMap: 'River',
  difficulty: 1,
  selectedFaction: 0,
  factions: [CASTLE, RAMPART],
  players: [{ color: 0, name: 'Red', faction: 0, factions: [CASTLE, RAMPART] }],
  wogOptionsEditable: true,
  wogOptions: [0, 0, 0, 0, 0, 0],
}

async function decode(): Promise<void> {}

Object.assign(HTMLImageElement.prototype, { decode })

const menu = document.createElement('nav')
const view = within(menu)
const send = vi.fn()
const onChange = vi.fn()

function openLobby() {
  const setup = createLobbySetup({ root: document.body, menu, send, onChange })

  function receive(state: Parameters<typeof setup.update>[0]): void {
    if (!setup.observe(state)) {
      setup.update(state)
    }
  }

  receive(LOBBY)

  return { setup, receive }
}

async function press(name: RegExp | string): Promise<void> {
  await setupUser().click(screen.getByRole('button', { name }))
}

async function pick(name: string): Promise<void> {
  await setupUser().click(screen.getByRole('radio', { name }))
}

beforeEach(() => {
  setLanguage('en')
  sessionStorage.clear()
  document.body.replaceChildren(menu)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({})))
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
  delete menu.dataset['kind']
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

it('holds the start until the engine confirms the scenario', async () => {
  const { receive } = openLobby()

  await press(/Browse maps/u)
  await setupUser().click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: /Dragon Pass/u,
    }),
  )

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseMap, 4)
  expect(await view.findByText('Selecting your scenario…')).toBeTruthy()

  receive(LOBBY)

  expect(await view.findByText('Selecting your scenario…')).toBeTruthy()

  receive({ ...LOBBY, selectedMap: 'Dragon Pass' })

  expect(await view.findByText(/Ready to play/u)).toBeTruthy()
})

it('sends the choices of the adventure and of its players', async () => {
  openLobby()

  await pick('Hard')
  await pick('70 %')

  expect(send.mock.calls).toEqual([
    [orderCodes.setDifficulty, 2],
    [orderCodes.setPlayerIncome, 0, 70],
  ])
  expect(await view.findByText('Applying game settings…')).toBeTruthy()

  send.mockClear()
  await setupUser().click(
    within(screen.getByRole('region', { name: 'Your castle' })).getByRole(
      'button',
    ),
  )
  await setupUser().click(
    await screen.findByRole('button', { name: /^Rampart/u }),
  )

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.chooseTown, 1)
})

it('shows the requested rule while the engine applies it', async () => {
  const { receive } = openLobby()

  await press('Options WoG')

  const commanders = within(
    screen.getByRole('radiogroup', { name: 'Commanders' }),
  )

  await setupUser().click(commanders.getByRole('radio', { name: 'On' }))

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.setWogRule, 0, 1)
  expect(await view.findByText('Applying setting…')).toBeTruthy()

  receive({ ...LOBBY, wogOptions: [1, 0, 0, 0, 0, 0] })

  expect(await view.findByText('Options up to date.')).toBeTruthy()
  expect(
    commanders.getByRole('radio', { name: 'On', checked: true }),
  ).toBeTruthy()
})

it('prepares a random map and says why it stopped', async () => {
  const limits = controlNetworkLimits()
  const { setup, receive } = openLobby()

  onChange.mockImplementation((state = LOBBY) => setup.update(state))
  await press('Random map generator')
  await press('Generate and start')

  expect(send).toHaveBeenCalledExactlyOnceWith(
    orderCodes.setRandomMap,
    ...[2, 1, 144, 0, 0],
  )
  expect(await view.findByText('Preparing custom map…')).toBeTruthy()

  await reachLimit(limits, PREPARATION_LIMIT)

  expect(
    await view.findByText('Could not prepare the custom map. Try again.'),
  ).toBeTruthy()

  await press('Generate and start')
  receive({ ...LOBBY, customMap: true, customMapOptions: RANDOM_MAP })

  expect(setup.isStarting()).toBe(true)

  setup.abandon()

  expect(setup.isStarting()).toBe(false)
})

it('adds an underground level to the random map', async () => {
  openLobby()

  await press('Random map generator')
  await setupUser().click(
    screen.getByRole('checkbox', { name: 'Underground level' }),
  )
  await press('Generate and start')

  expect(send).toHaveBeenCalledExactlyOnceWith(
    orderCodes.setRandomMap,
    ...[2, 1, 144, 1, 0],
  )
})

it('names a random map without protecting its words', async () => {
  const { receive } = openLobby()

  receive({
    ...LOBBY,
    selectedMap: 'Random Map',
    players: [{ color: 1, name: 'Blue', faction: 1 }],
    customMap: true,
    customMapOptions: RANDOM_MAP,
  })

  expect(await view.findByText('Random Map · Ready to play')).toBeTruthy()
})

it('forgets the requests when the lobby closes', async () => {
  const { receive } = openLobby()

  await pick('Hard')
  receive({ mode: 'menu' })
  menu.dataset['kind'] = 'menu'
  receive(LOBBY)

  expect(await view.findByText(/Ready to play/u)).toBeTruthy()
})

it('keeps the last lobby when the engine sends something else', async () => {
  const { receive } = openLobby()

  vi.stubGlobal('reportError', vi.fn())
  receive({ ...LOBBY, difficulty: NaN })

  expect(await view.findByText(/Ready to play/u)).toBeTruthy()
})
