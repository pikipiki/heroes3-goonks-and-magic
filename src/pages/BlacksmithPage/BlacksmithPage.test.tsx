import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { BlacksmithPage } from './BlacksmithPage'
import type { BlacksmithState } from '../../browser/engine/blacksmith-schema.mjs'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'

const BALLISTA: BlacksmithState = {
  unit: { name: 'Ballista' },
  cost: 2500,
  canBuy: true,
}

const send = vi.fn()

function show(extra: BlacksmithState = {}): StateStore<BlacksmithState> {
  const state = createStateStore({ ...BALLISTA, ...extra })

  render(<BlacksmithPage services={{ state, send }} />)

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('sells the machine and closes the forge', async () => {
  const user = userEvent.setup()

  show()

  expect(
    screen.getByRole('heading', { name: 'Blacksmith' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Ballista' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Ballista' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Gold' })).toBeInTheDocument()
  expect(screen.getByText('2,500')).toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Buy Ballista' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.confirm)

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.cancel)
})

it('upgrades the machine or buys an extra one', async () => {
  const user = userEvent.setup()

  show({
    upgrade: {
      level: 2,
      remaining: 3,
      qualified: true,
      currentStats: { baseHealth: 250 },
      nextStats: { baseHealth: 300 },
    },
    fleet: { stock: 2, owned: 1, cost: 1500, canBuy: true },
  })

  const stats = screen.getByLabelText('Current and next levels')

  expect(within(stats).getByText('250 → 300')).toBeInTheDocument()

  await user.click(
    screen.getByRole('button', { name: 'Buy one unit · 1,500 gold' }),
  )

  expect(send).toHaveBeenLastCalledWith(orderCodes.buyMachineFleet)

  await user.click(screen.getByRole('button', { name: 'Upgrade to level 2' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.confirm)
})

it('explains the refusal when the engine blocks the purchase', () => {
  const state = show()

  act(() => {
    state.publish({ ...BALLISTA, canBuy: false, alreadyOwned: true })
  })

  expect(screen.getByRole('status')).toHaveTextContent(
    'This hero already owns this war machine.',
  )
  expect(screen.getByRole('button', { name: 'Buy Ballista' })).toBeDisabled()
})
