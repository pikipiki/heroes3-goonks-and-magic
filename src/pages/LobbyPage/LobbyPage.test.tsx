import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { EMPTY_LOBBY } from '../../browser/lobby-locks.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { createPictureLibrary } from '../../browser/picture-library.mjs'
import { LobbyPage } from './LobbyPage'
import type { UserEvent } from '@testing-library/user-event'
import type { SendOrder } from '../../browser/engine/order-codes.mjs'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { LobbyScreenState } from '../../browser/lobby-locks.types.mjs'
import type { LobbyActions } from '../../browser/lobby-requests.types.mjs'
import type { PreviewState } from '../../browser/scenario-preview-source.types.mjs'

const CASTLE = { id: 0, name: 'Castle', key: 'core:castle' }
const RAMPART = { id: 1, name: 'Rampart', key: 'core:rampart' }

const READY: LobbyScreenState = {
  ...EMPTY_LOBBY,
  lobby: {
    lobbyReady: true,
    maps: [{ index: 0, name: 'Dragon Pass' }],
    selectedMap: 'Dragon Pass',
    selectedFaction: CASTLE.id,
    factions: [CASTLE, RAMPART],
  },
}

const NO_TERRAIN = createStateStore<PreviewState>({ status: 'missing' })

function noPreview(): typeof NO_TERRAIN {
  return NO_TERRAIN
}

interface RenderedLobby {
  readonly user: UserEvent
  readonly state: StateStore<LobbyScreenState>
  readonly send: SendOrder
  readonly actions: LobbyActions
}

function renderLobby(first: LobbyScreenState = READY): RenderedLobby {
  const user = userEvent.setup()
  const state = createStateStore(first)
  const send = vi.fn()

  const actions: LobbyActions = {
    chooseScenario: vi.fn(),
    chooseTown: vi.fn(),
    chooseDifficulty: vi.fn(),
    choosePlayerTown: vi.fn(),
    choosePlayerIncome: vi.fn(),
    chooseRule: vi.fn(),
    generateMap: vi.fn(),
  }

  render(
    <LobbyPage
      services={{
        root: document.body,
        state,
        library: createPictureLibrary(async () => true),
        previews: noPreview,
        send,
        actions,
      }}
    />,
  )

  return { user, state, send, actions }
}

function startButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Start adventure' })
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('starts the adventure or goes back to the menu', async () => {
  const { user, send } = renderLobby()

  expect(screen.getByText(/Ready to play/u)).toHaveTextContent(
    'Dragon Pass · Ready to play',
  )

  await user.click(startButton())

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.startGame)

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.cancel)
})

it('waits for the scenarios of the engine', () => {
  const { state } = renderLobby(EMPTY_LOBBY)

  expect(startButton()).toBeDisabled()
  expect(
    within(screen.getByRole('banner')).getByText(
      'Choose a map and difficulty.',
    ),
  ).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Your castle' })).toBeNull()

  act(() => state.publish(READY))

  expect(startButton()).toBeEnabled()
})

it('offers a random castle when the engine allows it', async () => {
  const { user, state, actions } = renderLobby()

  act(() =>
    state.publish({
      ...READY,
      lobby: { ...READY.lobby, allowRandomFaction: true },
    }),
  )

  await user.click(
    within(screen.getByRole('region', { name: 'Your castle' })).getByRole(
      'button',
    ),
  )
  await user.click(await screen.findByRole('button', { name: /^Random/u }))

  expect(actions.chooseTown).toHaveBeenCalledExactlyOnceWith(-1)
})

it('names a random map and explains why it stopped', () => {
  const { state } = renderLobby()
  const lobby = { ...READY.lobby, selectedMap: 'Random Map', customMap: true }

  act(() => state.publish({ ...READY, lobby }))

  expect(screen.getByText('Random Map · Ready to play')).toBeVisible()

  act(() => state.publish({ ...READY, lobby, failure: 'launch' }))

  expect(screen.queryByText(/Ready to play/u)).toBeNull()
})
