import { act, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { localeSession } from '../../../browser/locale-state.mjs'
import { ScreenServicesProvider } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { HomeMenuContainer } from './HomeMenuContainer'
import type { HomeState } from '../../../browser/home-screen.types.mjs'

const OFFLINE = { device: false, hosted: false }
const IDLE: HomeState = { connecting: false, launch: null, online: OFFLINE }

function setupHome(initial: HomeState = IDLE) {
  const state = createStateStore(initial)
  const send = vi.fn()
  const actions = { openHostedMatch: vi.fn(), restart: vi.fn() }

  render(
    <ScreenServicesProvider services={{ send }}>
      <HomeMenuContainer state={state} actions={actions} />
    </ScreenServicesProvider>,
  )

  const user = userEvent.setup()

  return { user, state, send, actions }
}

function buttonNames(): readonly (string | null)[] {
  return screen.getAllByRole('button').map((button) => button.textContent)
}

beforeEach(() => {
  localeSession.language = 'fr'
})

it.each([
  ['Nouvelle aventure', [orderCodes.openNewGame, 0]],
  ['Charger une partie', [orderCodes.openSavedGames]],
  ['Mode campagne', [orderCodes.openCampaigns]],
])('sends the order of « %s »', async (name, order) => {
  const { user, send } = setupHome()

  await user.click(screen.getByRole('button', { name }))

  expect(send).toHaveBeenCalledExactlyOnceWith(...order)
})

it('holds every game choice while the engine opens the one that was pressed', () => {
  const { state } = setupHome()
  const launch = { action: orderCodes.openCampaigns, at: 0, failed: false }

  act(() => state.publish({ ...IDLE, launch }))

  expect(screen.getByRole('button', { busy: true })).toHaveTextContent(
    'Mode campagne',
  )
  expect(
    screen.getByRole('button', { name: 'Nouvelle aventure' }),
  ).toBeDisabled()
  expect(
    screen.getByRole('button', { name: 'Charger une partie' }),
  ).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Mode campagne' })).toBeDisabled()

  act(() => state.publish({ ...IDLE, launch: { ...launch, failed: true } }))

  expect(screen.queryByRole('button', { busy: true })).not.toBeInTheDocument()
})

it('keeps the way to the online menu and back while a game opens', async () => {
  const launch = { action: orderCodes.openNewGame, at: 0, failed: false }
  const online = { device: true, hosted: true }
  const { user, send } = setupHome({ ...IDLE, launch, online })

  await user.click(screen.getByRole('button', { name: 'Multijoueur' }))

  expect(
    screen.getByRole('button', { name: 'Appareil de l’hôte' }),
  ).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Serveur dédié' })).toBeEnabled()

  await user.click(screen.getByRole('button', { name: 'Retour' }))

  expect(screen.getByRole('button', { name: 'Multijoueur' })).toHaveFocus()
  expect(
    screen.getByRole('button', { name: 'Charger une partie' }),
  ).toBeDisabled()
  expect(send).not.toHaveBeenCalled()
})

it('opens the online choices and returns to the button that led there', async () => {
  const online = { device: true, hosted: true }
  const { user, send, actions } = setupHome({ ...IDLE, online })

  await user.click(screen.getByRole('button', { name: 'Multijoueur' }))

  expect(screen.getByRole('heading', { name: 'Multijoueur' })).toHaveFocus()
  expect(buttonNames()).toEqual([
    'Appareil de l’hôte',
    'Serveur dédié',
    'Retour',
  ])

  await user.click(screen.getByRole('button', { name: 'Appareil de l’hôte' }))

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.openOnlineLobby)

  await user.click(screen.getByRole('button', { name: 'Serveur dédié' }))

  expect(actions.openHostedMatch).toHaveBeenCalledOnce()

  await user.click(screen.getByRole('button', { name: 'Retour' }))

  expect(screen.getByRole('button', { name: 'Multijoueur' })).toHaveFocus()
})

it.each([
  [{ device: true, hosted: false }, ['Appareil de l’hôte', 'Retour']],
  [{ device: false, hosted: true }, ['Serveur dédié', 'Retour']],
])('offers only the available online choices', async (online, expected) => {
  const { user } = setupHome({ ...IDLE, online })

  await user.click(screen.getByRole('button', { name: 'Multijoueur' }))

  expect(buttonNames()).toEqual(expected)
})

it('explains the wait, then returns to the first menu', async () => {
  const online = { device: true, hosted: false }
  const { user, state } = setupHome({ ...IDLE, online })

  await user.click(screen.getByRole('button', { name: 'Multijoueur' }))
  act(() => state.publish({ ...IDLE, connecting: true, online }))

  expect(
    screen.getByRole('heading', { name: 'Ouverture des options de partie' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Préparation de ta partie…')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()

  act(() => state.publish(IDLE))

  expect(buttonNames()).toEqual([
    'Nouvelle aventure',
    'Charger une partie',
    'Mode campagne',
  ])
})
