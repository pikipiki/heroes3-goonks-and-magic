import { act, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { localeSession } from '../../../browser/locale-state.mjs'
import { LaunchStatusContainer } from './LaunchStatusContainer'
import type { HomeState } from '../../../browser/home-screen.types.mjs'

const LAUNCH = { action: orderCodes.openNewGame, at: 0, failed: false }

const OPENING: HomeState = {
  connecting: false,
  launch: LAUNCH,
  online: { device: false, hosted: false },
}

beforeEach(() => {
  localeSession.language = 'fr'
})

it('shows the wait, then one restart when the engine does not answer', async () => {
  const user = userEvent.setup()
  const state = createStateStore(OPENING)
  const actions = { openHostedMatch: vi.fn(), restart: vi.fn() }

  render(<LaunchStatusContainer state={state} actions={actions} />)

  expect(
    screen.getByRole('progressbar', {
      name: 'Ouverture des options de partie',
    }),
  ).toBeInTheDocument()

  act(() => state.publish({ ...OPENING, launch: { ...LAUNCH, failed: true } }))

  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()

  const restart = screen.getByRole('button', {
    name: 'Redémarrer et réessayer',
  })

  await user.click(restart)

  expect(actions.restart).toHaveBeenCalledExactlyOnceWith(
    orderCodes.openNewGame,
  )
  expect(restart).toBeDisabled()
})
