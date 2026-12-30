import { mapName } from './native-game.mjs'

import type { Locator, Page } from 'playwright-core'

import type {
  SharedDeviceGame,
  SharedDeviceState,
} from './shared-device-steps.types.mjs'

const localPlayers = 2
const openLobby = 20
const button: (scope: Page | Locator, name: string | RegExp) => Locator = (
  scope,
  name,
) => scope.getByRole('button', { name })

export const localSeats = { red: 'PlayerOrAI', blue: 'PlayerOrAI' }

export async function takeSeat(
  game: SharedDeviceGame,
  previous?: number,
): Promise<SharedDeviceState> {
  const { page } = game
  await game.reach(
    'The call',
    ({ mode, turn, currentPlayer }) =>
      mode === 'dialog' && turn && currentPlayer !== previous,
  )
  await button(
    page.getByRole('dialog', { name: 'Game message' }),
    /Confirm$/u,
  ).tap()
  return game.reach('The map', ({ mode, turn }) => mode === 'map' && turn)
}

export async function startForTwo(
  game: SharedDeviceGame,
  map: Buffer,
): Promise<SharedDeviceState> {
  const { page } = game
  await game.prepare({ file: map.toString('base64') })
  await game.command(openLobby, localPlayers)
  await game.reach(
    'The lobby',
    ({ mode, lobbyReady }) => mode === 'lobby' && lobbyReady,
  )
  await button(page, /Browse maps/u).tap()
  await button(page, new RegExp(mapName, 'u')).tap()
  await game.reach(
    'The map for two',
    ({ selectedMap, lobbyHumanCount }) =>
      selectedMap === mapName && lobbyHumanCount === localPlayers,
  )
  await button(page, 'Start adventure').tap()
  return takeSeat(game)
}
