import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { ArmyUpgradePage } from './ArmyUpgradePage'
import type { ArmyUpgradeViewState } from './ArmyUpgradePage.types'

const READY: ArmyUpgradeViewState = {
  rows: [
    {
      key: 'first',
      fromName: 'Imp',
      name: 'Familiar',
      count: 10,
      portrait: undefined,
    },
    {
      key: 'armed',
      fromName: 'Pikeman',
      name: 'Halberdier',
      count: 4,
      portrait: {
        kind: 'canvas',
        creatureId: '4',
        creatureKey: 'core:halberdier',
        label: 'Halberdier',
      },
    },
  ],
  prices: [{ name: 'Gold', picture: '', amount: '500' }],
  status: 'Review the total cost.',
  unavailable: false,
  pending: false,
  canConfirm: true,
}

it('keeps the existing controls and locks them while the army is being upgraded', async () => {
  const player = userEvent.setup()
  const state = createStateStore(READY)
  const confirm = vi.fn()
  const close = vi.fn()

  render(
    <ArmyUpgradePage
      state={state}
      actions={{ confirm, close }}
      paintCanvas={vi.fn()}
    />,
  )

  const upgrade = screen.getByRole('button', {
    name: /Confirm upgrades|Confirmer les améliorations/u,
  })
  const cancel = screen.getByRole('button', { name: /Cancel|Annuler/u })
  const exit = screen.getByRole('button', { name: /Close|Fermer/u })

  expect(screen.getByText('→ Familiar × 10')).toBeInTheDocument()
  expect(screen.getByText('500')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Halberdier' })).toBeInTheDocument()

  await player.click(upgrade)

  expect(confirm).toHaveBeenCalledOnce()

  act(() =>
    state.publish({
      ...READY,
      pending: true,
      canConfirm: false,
      status: 'Upgrading…',
    }),
  )

  expect(upgrade).toBeDisabled()
  expect(cancel).toBeDisabled()
  expect(exit).toBeDisabled()
  expect(screen.getByRole('status')).toHaveTextContent('Upgrading…')
  expect(close).not.toHaveBeenCalled()
})

it('renders the explanation and only the visible close control for unavailable quotes', async () => {
  const player = userEvent.setup()
  const state = createStateStore({
    ...READY,
    rows: [],
    prices: [],
    unavailable: true,
    canConfirm: false,
    status: 'Town unavailable.',
  })
  const confirm = vi.fn()
  const close = vi.fn()

  render(
    <ArmyUpgradePage
      state={state}
      actions={{ confirm, close }}
      paintCanvas={vi.fn()}
    />,
  )

  expect(screen.getByRole('status')).toHaveTextContent('Town unavailable.')
  expect(screen.getAllByRole('button')).toHaveLength(1)

  await player.click(screen.getByRole('button', { name: /Close|Fermer/u }))

  expect(close).toHaveBeenCalledOnce()
  expect(confirm).not.toHaveBeenCalled()
})
