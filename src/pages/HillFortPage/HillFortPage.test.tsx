import { act, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { EMPTY_CHOICE } from '../../browser/hill-fort-choice.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { HillFortPage } from './HillFortPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { FortSession } from '../../browser/hill-fort-choice.types.mjs'
import type { ResourcePrice } from '../../browser/resource-prices.types.mjs'

const GOLD_PRICE = 360
const WOOD_PRICE = 2

const OPEN_FORT: FortSession = {
  ...EMPTY_CHOICE,
  fort: {
    windowToken: 7,
    turn: true,
    resources: [WOOD_PRICE, GOLD_PRICE],
    hillFort: {
      hash: 41,
      armyId: 5,
      title: 'Hill Fort',
      units: [
        {
          slot: 0,
          name: 'Pikeman',
          count: 12,
          available: true,
          limited: false,
          targetName: 'Halberdier',
          cost: [WOOD_PRICE, GOLD_PRICE],
        },
        {
          slot: 1,
          name: 'Archer',
          count: 3,
          available: true,
          limited: false,
          cost: [],
        },
        { slot: 2, name: 'Angel', count: 1, available: false, limited: false },
      ],
    },
  },
}

const actions = {
  toggleTroop: vi.fn(),
  toggleAll: vi.fn(),
  upgrade: vi.fn(),
  cancel: vi.fn(),
  close: vi.fn(),
}

function pricesOf(cost: readonly number[]): readonly ResourcePrice[] {
  return cost.map((amount) => ({
    name: amount === GOLD_PRICE ? 'Gold' : 'Wood',
    picture: amount === GOLD_PRICE ? '/gold.png' : '',
    amount: String(amount),
  }))
}

function show(session: FortSession = OPEN_FORT): StateStore<FortSession> {
  const state = createStateStore(session)

  render(<HillFortPage services={{ state, actions, pricesOf }} />)

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('shows the army with its prices and sends the choices', async () => {
  const user = userEvent.setup()

  show()

  expect(screen.getByRole('heading', { name: 'Hill Fort' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Army' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Gold' })).toBeInTheDocument()
  expect(screen.getByText('Wood')).toBeInTheDocument()
  expect(screen.getByText('Free')).toBeInTheDocument()
  expect(screen.getByText('Fully upgraded')).toBeInTheDocument()
  expect(screen.getByText('—')).toBeInTheDocument()

  await user.click(screen.getByRole('checkbox', { name: 'Archer' }))

  expect(actions.toggleTroop).toHaveBeenCalledExactlyOnceWith(1)

  await user.click(screen.getByRole('button', { name: 'Check all' }))

  expect(actions.toggleAll).toHaveBeenCalledOnce()

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(actions.close).toHaveBeenCalledOnce()
})

it('asks for a confirmation, then waits for the fort', async () => {
  const user = userEvent.setup()
  const chosen = { ...OPEN_FORT, selected: [0], confirming: true }
  const state = show(chosen)

  expect(screen.getByText('Confirm upgrades')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(actions.cancel).toHaveBeenCalledOnce()

  await user.click(screen.getByRole('button', { name: 'Confirm' }))

  expect(actions.upgrade).toHaveBeenCalledOnce()

  act(() => {
    state.publish({ ...chosen, pending: 41 })
  })

  expect(screen.getByText('Upgrading…')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled()
})
