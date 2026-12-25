import { act, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { SavedGamesPage } from './SavedGamesPage'
import type { SavedGamesScreenState } from '../../browser/saved-games.types.mjs'

const AUTOSAVE: SavedGamesScreenState = {
  saves: {
    lobbyReady: true,
    maps: [{ index: 2, name: 'Autosave', file: 'Saves/Goonk-auto.vsgm1' }],
    selectedIndex: 2,
    selectedMap: 'Autosave',
  },
  requestedIndex: null,
}

const DUEL: SavedGamesScreenState = {
  saves: {
    lobbyReady: true,
    maps: [{ index: 0, name: 'Duel' }],
    selectedIndex: 0,
    selectedMap: 'Duel',
  },
  requestedIndex: null,
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('loads the selected save or goes back to the menu', async () => {
  const user = userEvent.setup()
  const send = vi.fn()
  const actions = { choose: vi.fn(), deleteAutosave: vi.fn() }

  render(
    <SavedGamesPage
      services={{
        root: document.body,
        state: createStateStore(DUEL),
        send,
        actions,
      }}
    />,
  )

  expect(screen.getByText(/Ready to play/u)).toHaveTextContent(
    'Duel · Ready to play',
  )

  await user.click(screen.getByRole('button', { name: 'Load game' }))

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.startGame)

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(send).toHaveBeenCalledTimes(2)
})

it('waits for the engine before loading', () => {
  const state = createStateStore<SavedGamesScreenState>({
    saves: {},
    requestedIndex: null,
  })

  render(
    <SavedGamesPage
      services={{
        root: document.body,
        state,
        send: vi.fn(),
        actions: { choose: vi.fn(), deleteAutosave: vi.fn() },
      }}
    />,
  )

  const load = screen.getByRole('button', { name: 'Load game' })

  expect(load).toBeDisabled()
  expect(
    within(screen.getByRole('banner')).getByText('Choose save'),
  ).toBeVisible()

  act(() => state.publish(DUEL))

  expect(load).toBeEnabled()
})

it('holds the whole screen while the autosave is being deleted', async () => {
  const user = userEvent.setup()
  const deletion = new Promise<void>(() => {})

  render(
    <SavedGamesPage
      services={{
        root: document.body,
        state: createStateStore(AUTOSAVE),
        send: vi.fn(),
        actions: {
          choose: vi.fn(),
          deleteAutosave: vi.fn().mockReturnValue(deletion),
        },
      }}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Delete autosave' }))
  await user.click(screen.getByRole('button', { name: 'Delete' }))

  expect(await screen.findByRole('button', { name: 'Close' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Load game' })).toBeDisabled()
  expect(screen.getByText('Applying game settings…')).toBeInTheDocument()
})

it('keeps the focus on the card while the engine selects another save', async () => {
  const user = userEvent.setup()

  const saves = {
    ...DUEL.saves,
    maps: [
      { index: 0, name: 'Duel' },
      { index: 1, name: 'Castle' },
    ],
  }

  const state = createStateStore<SavedGamesScreenState>({
    saves,
    requestedIndex: null,
  })

  function choose(requestedIndex: number): void {
    state.publish({ saves, requestedIndex })
  }

  render(
    <SavedGamesPage
      services={{
        root: document.body,
        state,
        send: vi.fn(),
        actions: { choose, deleteAutosave: vi.fn() },
      }}
    />,
  )

  await user.click(screen.getByRole('button', { name: /^Saved adventure/u }))
  await user.click(screen.getByRole('button', { name: 'Castle' }))

  const card = await screen.findByRole('region', { busy: true })

  await waitFor(() => expect(card).toHaveFocus())
})
