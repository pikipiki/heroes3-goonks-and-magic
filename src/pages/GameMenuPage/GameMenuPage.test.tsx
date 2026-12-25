import { act, render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { CLOSED_MENU } from '../../browser/game-menu-state.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { GameMenuPage } from './GameMenuPage'
import type { UserEvent } from '@testing-library/user-event'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { GameMenuActions } from '../../browser/game-menu-screen.types.mjs'
import type { GameMenuScreenState } from '../../browser/game-menu-state.types.mjs'

const PICTURES = {
  mapMovement: 'map.png',
  enemyMovement: 'enemy.png',
  battleMovement: 'battle.png',
  spellSelection: 'spell.png',
}

const HOME: GameMenuScreenState = {
  ...CLOSED_MENU,
  open: true,
  game: { mode: 'map', day: 1, autosaveAllowed: true },
  sound: { muted: false, pending: null, ready: true, phase: 'running' },
  movement: {
    moveTime: 150,
    hideEnemyMoves: false,
    ready: true,
    pending: false,
  },
  alerts: { supported: true, enabled: false, pending: false },
  preferences: {
    mapOneClick: true,
    battleOneClick: false,
    spellOneClick: false,
    lossEstimates: true,
    battleView: 'vertical',
  },
  temporaryStorage: false,
  hostedMatches: false,
  mobileLayout: false,
}

interface RenderedMenu {
  readonly user: UserEvent
  readonly state: StateStore<GameMenuScreenState>
  readonly actions: GameMenuActions
}

function renderMenu(first: Partial<GameMenuScreenState> = {}): RenderedMenu {
  const user = userEvent.setup()
  const state = createStateStore<GameMenuScreenState>({ ...HOME, ...first })

  const actions: GameMenuActions = {
    show: vi.fn(),
    back: vi.fn(),
    close: vi.fn(),
    save: vi.fn(),
    leaveGame: vi.fn(),
    useCheat: vi.fn(),
    toggleSound: vi.fn(),
    toggleAlerts: vi.fn(),
    changeMovement: vi.fn(),
    changePreferences: vi.fn(),
    changeLanguage: vi.fn(),
    manageStorage: vi.fn(),
    mountHostedMatch: vi.fn(() => vi.fn()),
  }

  render(
    <GameMenuPage
      services={{
        root: document.body,
        state,
        actions,
        pictures: PICTURES,
        hostname: 'goonk.example',
      }}
    />,
  )

  return { user, state, actions }
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('opens each page and closes the menu', async () => {
  const { user, actions } = renderMenu()

  await user.click(screen.getByRole('button', { name: 'Settings' }))
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await user.click(screen.getByRole('button', { name: 'New game' }))

  expect(actions.show).toHaveBeenNthCalledWith(1, 'settings')
  expect(actions.show).toHaveBeenNthCalledWith(2, 'new-game')
  expect(actions.save).toHaveBeenCalledOnce()

  await user.click(screen.getByRole('button', { name: 'Close' }))
  await user.keyboard('{Escape}')

  expect(actions.close).toHaveBeenCalledTimes(2)
})

it('offers only the commands that the game allows', () => {
  renderMenu({
    game: { mode: 'menu', cheatsAllowed: false },
    hostedMatches: true,
  })

  expect(
    screen
      .getAllByRole('button')
      .map(({ textContent }) => textContent)
      .slice(1),
  ).toEqual(['Multiplayer on a dedicated server', 'Settings', 'Game storage'])
})

it('moves the focus to the title when the focused page leaves', () => {
  const { state } = renderMenu()

  act(() => screen.getByRole('button', { name: 'Settings' }).focus())
  act(() => state.publish({ ...HOME, page: 'cheats' }))

  const title = screen.getByRole('heading', { name: 'Cheat codes' })

  expect(title).toHaveFocus()

  act(() => title.blur())

  expect(title).not.toHaveAttribute('tabindex')

  act(() => state.publish({ ...HOME, returnedFrom: 'cheats' }))

  expect(screen.getByRole('button', { name: 'Cheat codes' })).toHaveFocus()
})

it('sends each setting', async () => {
  const { user, actions } = renderMenu({ page: 'settings' })

  await user.click(screen.getByRole('checkbox', { name: 'One-click movement' }))
  await user.click(
    screen.getByRole('checkbox', { name: 'One-click troop movement' }),
  )
  await user.click(
    screen.getByRole('checkbox', { name: 'One-click spell selection' }),
  )
  await user.click(
    screen.getByRole('checkbox', { name: 'Casualty and healing estimates' }),
  )
  await user.click(screen.getByRole('combobox', { name: 'Battlefield' }))
  await user.click(await screen.findByRole('option', { name: 'Classic view' }))

  expect(vi.mocked(actions.changePreferences).mock.calls).toEqual([
    [{ mapOneClick: false }],
    [{ battleOneClick: true }],
    [{ spellOneClick: true }],
    [{ lossEstimates: false }],
    [{ battleView: 'classic' }],
  ])

  await user.click(
    screen.getByRole('checkbox', { name: 'Hide enemy movement' }),
  )

  expect(actions.changeMovement).toHaveBeenLastCalledWith({
    hideEnemyMoves: true,
  })

  await user.click(screen.getByRole('switch', { name: 'Sound' }))
  await user.click(screen.getByRole('switch', { name: 'Enable notifications' }))
  await user.click(screen.getByRole('button', { name: 'Back' }))

  expect(actions.toggleSound).toHaveBeenCalledOnce()
  expect(actions.toggleAlerts).toHaveBeenCalledOnce()
  expect(actions.back).toHaveBeenCalledOnce()
})

it('chooses the vertical battle view', async () => {
  const { user, actions } = renderMenu({
    page: 'settings',
    preferences: { ...HOME.preferences, battleView: 'classic' },
  })

  await user.click(screen.getByRole('combobox', { name: 'Battlefield' }))
  await user.click(await screen.findByRole('option', { name: 'Vertical view' }))

  expect(actions.changePreferences).toHaveBeenCalledExactlyOnceWith({
    battleView: 'vertical',
  })
})

it('holds the chosen speed while its list has the focus', async () => {
  const { user, state, actions } = renderMenu({ page: 'settings' })
  const slower = { ...HOME.movement, moveTime: 200 }

  await user.click(
    screen.getByRole('combobox', { name: 'Hero movement speed' }),
  )
  await user.click(await screen.findByRole('option', { name: 'Fast' }))

  expect(actions.changeMovement).toHaveBeenCalledExactlyOnceWith({
    moveTime: 100,
  })

  const speed = await screen.findByRole('combobox', {
    name: 'Hero movement speed',
  })

  await waitFor(() => expect(speed).toHaveFocus())

  act(() => state.publish({ ...HOME, page: 'settings', movement: slower }))

  expect(speed).toHaveTextContent('Fast')

  await user.tab()

  expect(speed).toHaveTextContent('Slow')
})

it('shows a sound and notifications that are switched', () => {
  renderMenu({
    page: 'settings',
    sound: { ...HOME.sound, muted: true, pending: true },
    alerts: { ...HOME.alerts, enabled: true, pending: true },
  })

  const sound = screen.getByRole('switch', { name: 'Sound' })
  const alerts = screen.getByRole('switch', { name: 'Notifications on' })

  expect(sound).toHaveTextContent('Sound muted')
  expect(sound).toBeDisabled()
  expect(alerts).toBeChecked()
  expect(alerts).toBeDisabled()
})

it('applies a cheat code to the right target', async () => {
  const { user, state, actions } = renderMenu({ page: 'cheats' })

  expect(screen.getByText('No game selected')).toBeVisible()

  act(() =>
    state.publish({
      ...HOME,
      page: 'cheats',
      game: { cheatReady: true, cheatsAllowed: true, heroName: 'Sandro' },
    }),
  )

  expect(screen.getByText('Sandro')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Apply : Gain a level' }))

  expect(actions.useCheat).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ id: 5 }),
  )
})

it('describes the storage and what holds it', async () => {
  const { user, state, actions } = renderMenu({ page: 'storage' })

  expect(screen.getByText('goonk.example')).toBeVisible()
  expect(screen.getAllByText('Calculating…')).toHaveLength(2)

  const storage: GameMenuScreenState = {
    ...HOME,
    page: 'storage',
    storage: {
      phase: 'measured',
      gameBytes: 2048,
      saveBytes: 1024,
      saveFiles: 1,
    },
  }

  act(() => state.publish(storage))

  expect(screen.getByText('2 KB')).toBeVisible()
  expect(screen.getByText('1 KB · 1 file')).toBeVisible()

  await user.click(screen.getByRole('button', { name: /^Where can I/u }))
  await user.click(screen.getByRole('button', { name: /^Quit game/u }))

  expect(actions.show).toHaveBeenCalledExactlyOnceWith('storage-help')
  expect(actions.manageStorage).toHaveBeenCalledOnce()

  act(() => state.publish({ ...storage, game: { mode: 'battle' } }))

  expect(screen.getByText(/^Finish combat/u)).toBeVisible()

  act(() => state.publish({ ...storage, temporaryStorage: true }))

  expect(screen.getByText(/^Temporary mode/u)).toBeVisible()

  act(() => state.publish({ ...storage, page: 'storage-help' }))

  expect(screen.getByRole('link', { name: 'Chrome help' })).toBeVisible()
})

it('asks before leaving the game', async () => {
  const { user, state, actions } = renderMenu({ page: 'new-game' })
  const confirm = screen.getByRole('button', { name: 'Return to main menu' })

  await user.click(confirm)

  expect(actions.leaveGame).toHaveBeenCalledOnce()

  act(() => state.publish({ ...HOME, page: 'new-game', leaving: true }))

  expect(confirm).toBeDisabled()
})

it('mounts the hosted games once and releases them', () => {
  const { state, actions } = renderMenu({ page: 'hosted-match' })
  const release = vi.mocked(actions.mountHostedMatch).mock.results[0]?.value

  act(() => state.publish({ ...HOME, page: 'hosted-match', saving: true }))

  expect(actions.mountHostedMatch).toHaveBeenCalledOnce()
  expect(release).not.toHaveBeenCalled()

  act(() => state.publish(HOME))

  expect(release).toHaveBeenCalledOnce()
})

it('announces the turn of the other player outside the menu', () => {
  const waiting = { mode: 'map', onlineGame: true, turn: false }
  const { state } = renderMenu({ open: false, game: waiting })

  expect(screen.getByRole('status')).toHaveTextContent(
    'Waiting for the other player’s turn…',
  )

  act(() =>
    state.publish({ ...HOME, open: false, game: { ...waiting, turn: true } }),
  )

  expect(screen.queryByRole('status')).not.toBeInTheDocument()

  act(() =>
    state.publish({
      ...HOME,
      open: false,
      game: waiting,
      mobileLayout: true,
    }),
  )

  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
