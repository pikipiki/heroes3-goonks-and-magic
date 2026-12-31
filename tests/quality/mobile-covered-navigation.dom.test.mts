import { required } from '../../src/browser/required-value.mts'
import { userEvent, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'
import { marketFrame } from './market-fixtures.mts'

declare const window: Partial<
  Pick<typeof globalThis, 'goonkNativeWindowToken' | 'goonkMobileState'>
>

let environment: ReturnType<typeof installMobileEnv>
const screen = within(document.body)
const user = userEvent.setup()

beforeAll(async () => {
  environment = installMobileEnv({ language: 'en' })
  localeSession.language = 'en'
  await import('../../web/mobile.mjs')
})

afterAll(() => {
  installScreenComponents().dispose()
  environment.restore()
  document.body.replaceChildren()
})

const labels = () =>
  within(screen.getByRole('navigation', { name: 'Actions du jeu' }))
    .queryAllByRole('button')
    .map((button) => button.textContent)

it.each([
  ['en', 'Classic', 'Mobile view'],
  ['fr', 'Classique', 'Vue mobile'],
] satisfies ['fr' | 'en', string, string][])(
  'leaves no game action under the mobile marketplace in %s',
  async (language, classicView, mobileView) => {
    localeSession.language = language
    sendState({ mode: 'map', turn: true }, environment)
    sendState(marketFrame(), environment)

    expect(labels()).toEqual([])

    const command = environment.runtime._vcmiMobileCommand

    await user.click(screen.getByRole('button', { name: classicView }))

    expect(labels()).toEqual([mobileView, '↩ Back'])

    command.mockClear()
    await user.click(
      within(
        screen.getByRole('navigation', { name: 'Actions du jeu' }),
      ).getByRole('button', { name: '↩ Back' }),
    )

    expect(command).toHaveBeenCalledOnce()

    await user.click(
      within(
        screen.getByRole('navigation', { name: 'Actions du jeu' }),
      ).getByRole('button', { name: mobileView }),
    )

    expect(labels()).toEqual([])

    localeSession.language = 'en'
  },
)

it('leaves no game action under the mobile online lobby', async () => {
  const lobby = {
    mode: 'online-lobby',
    onlinePage: 'browser',
    onlineCanCreate: true,
    onlineAccount: 'Guest',
  }

  sendState(lobby, environment)

  expect(labels(), 'an engine without rooms keeps its own actions').toContain(
    'Create game',
  )

  environment.runtime._vcmiOnlineRoomAction = vi.fn()
  sendState(lobby, environment)

  expect(labels()).toEqual([])

  await user.click(screen.getByRole('button', { name: 'More actions' }))
  await user.click(screen.getByRole('menuitem', { name: 'Classic view' }))

  expect(labels()).toContain('Create game')

  await user.click(
    within(
      screen.getByRole('navigation', { name: 'Actions du jeu' }),
    ).getByRole('button', { name: 'Mobile view' }),
  )

  expect(labels()).toEqual([])

  sendState({ mode: 'map', turn: true }, environment)

  expect(labels()).not.toEqual([])
})

it.each(['menu', 'lobby', 'load', 'campaign'])(
  'keeps the game scene out of the %s screen and restores the same canvas',
  (mode) => {
    const label = 'Touch game scene'

    sendState({ mode: 'map', turn: true }, environment)

    const scene = screen.getByLabelText<HTMLCanvasElement>(label)

    expect(scene.isConnected).toBe(true)

    sendState({ mode }, environment)

    expect(screen.queryByLabelText(label)).toBeNull()
    expect([scene.width, scene.height]).toEqual([0, 0])

    sendState({ mode }, environment)

    expect(screen.queryByLabelText(label)).toBeNull()

    sendState({ mode: 'map', turn: true }, environment)

    expect(screen.getByLabelText(label)).toBe(scene)
  },
)

it.each(['menu', 'lobby', 'load', 'campaign'])(
  'keeps the loading artwork while the engine still reports the %s screen',
  (mode) => {
    const label = 'Touch game scene'

    sendState({ mode }, environment)

    expect(screen.queryByLabelText(label)).toBeNull()

    sendState({ mode, sessionState: 5 }, environment)

    expect(
      screen.getByRole('progressbar', { name: 'Loading adventure…' })
        .isConnected,
    ).toBe(true)
    expect(screen.getByLabelText(label).isConnected).toBe(true)

    sendState({ mode: 'map', turn: true, sessionState: 6 }, environment)

    expect(screen.getByLabelText(label).isConnected).toBe(true)

    sendState({ mode, sessionState: 0 }, environment)
  },
)

const launchLobby = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'Arrogance',
  difficulty: 1,
  selectedFaction: 0,
  factions: [{ id: 0, key: 'core:castle', name: 'Castle' }],
  maps: [
    {
      index: 0,
      name: 'Arrogance',
      width: 72,
      height: 72,
      players: 2,
      castleChoice: true,
    },
  ],
  players: [],
}

it('draws the loading artwork as soon as the launch button is pressed', async () => {
  sendState({ mode: 'map', turn: true, sessionState: 6 }, environment)

  const scene = screen.getByLabelText<HTMLCanvasElement>('Touch game scene')
  const { drawImage } = required(scene.getContext('2d'), 'scene context')

  if (!vi.isMockFunction(drawImage)) {
    throw new Error('Missing drawImage mock')
  }

  setElementSize(scene, 390, 844)
  sendState({ mode: 'menu', sessionState: 0 }, environment)
  sendState({ ...launchLobby, sessionState: 3, windowToken: 2 }, environment)

  expect(scene.isConnected).toBe(false)

  vi.stubGlobal('goonkNativeWindowToken', 3)

  try {
    await user.click(
      await screen.findByRole('button', { name: 'Start adventure' }),
    )
    drawImage.mockClear()
    sendState({ mode: 'menu', sessionState: 5, windowToken: 2 }, environment)

    expect(scene.isConnected).toBe(true)
    expect(drawImage).toHaveBeenCalled()

    const firstDraw = required(drawImage.mock.calls[0], 'loading artwork')

    expect(firstDraw[0]).toBe(environment.canvas)
  } finally {
    delete window.goonkNativeWindowToken
    sendState({ mode: 'map', turn: true, sessionState: 6 }, environment)
  }
})

it.each([
  ['en', 'Start adventure', /could not start.*back at the menu/u],
  ['fr', 'Commencer l’aventure', /n’a pas pu démarrer.*retour au menu/u],
] satisfies ['fr' | 'en', string, RegExp][])(
  'gives the menu back with a message when a launch fails in %s',
  async (language, start, message) => {
    localeSession.language = language

    const menu = { mode: 'menu', sessionState: 0, windowToken: 1 }

    sendState(menu, environment)
    sendState({ ...launchLobby, sessionState: 3, windowToken: 2 }, environment)
    await user.click(await screen.findByRole('button', { name: start }))
    sendState({ ...menu, sessionState: 3, windowToken: 3 }, environment)

    expect(screen.getByRole('progressbar').isConnected).toBe(true)
    expect(screen.queryByText(message)).toBeNull()

    sendState({ ...menu, sessionState: 3 }, environment)

    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByText(message).isConnected).toBe(true)

    const menuState = required(window.goonkMobileState, 'menu state')

    expect(menuState.mode).toBe('menu')

    sendState({ ...launchLobby, sessionState: 3, windowToken: 4 }, environment)

    const restart = await screen.findByRole<HTMLButtonElement>('button', {
      name: start,
    })

    expect(restart.disabled).toBe(false)

    localeSession.language = 'en'
  },
)

it('frees the map generator when a random map fails to launch', async () => {
  const menu = { mode: 'menu', sessionState: 0, windowToken: 1 }
  const lobby = { ...launchLobby, sessionState: 3, windowToken: 2 }

  const generate = () =>
    screen.findByRole<HTMLButtonElement>('button', {
      name: 'Generate and start',
    })

  sendState(menu, environment)
  sendState(lobby, environment)
  await user.click(
    await screen.findByRole('button', { name: 'Random map generator' }),
  )
  await user.click(await generate())
  sendState(
    {
      ...lobby,
      customMap: true,
      customMapOptions: { players: 2, humans: 1, size: 144, levels: 1 },
    },
    environment,
  )

  const lastOrder = required(
    environment.runtime._vcmiMobileCommand.mock.lastCall,
    'last order',
  )

  expect(lastOrder[0]).toBe(22)

  sendState({ ...menu, sessionState: 3, windowToken: 3 }, environment)

  expect(screen.getByRole('progressbar').isConnected).toBe(true)

  sendState({ ...menu, sessionState: 7 }, environment)

  expect(screen.queryByRole('progressbar')).toBeNull()

  sendState(lobby, environment)
  await user.click(
    await screen.findByRole('button', { name: 'Random map generator' }),
  )

  expect((await generate()).disabled).toBe(false)
})
