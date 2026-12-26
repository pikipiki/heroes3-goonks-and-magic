import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { CaveBuilderShell } from './CaveBuilderShell'

import type { CaveBuilderOffersView } from '../../../browser/cave-builder-view.types.mjs'
import type { CaveBuilderShellState } from './CaveBuilderShell.types'

const CONFIRM = /^(Confirm|Confirmer)$/u
const CLOSE = /^(Close|Fermer)$/u
const CHOICE = { offerIndex: 0, operation: 0, selection: 10, option: 0 }
const OFFER_LABEL = 'Demolish the hall'
const INTACT_VIEW: CaveBuilderOffersView = {
  intro: [{ text: 'Two demolitions remaining' }],
  buildings: [
    {
      name: 'Town Hall',
      lines: [{ text: 'Costs 500 gold' }],
      actions: [{ choice: CHOICE, enabled: true, label: OFFER_LABEL }],
    },
  ],
  actions: [],
}

function translateStatus(status: string): string {
  return status
}

it('keeps confirmation disabled without a selected offer', async () => {
  const onConfirm = vi.fn()
  const state = createStateStore<CaveBuilderShellState>({
    status: 'Choose an offer',
    canConfirm: false,
    selectedIndex: undefined,
    offers: { intro: [], buildings: [], actions: [] },
  })
  const user = userEvent.setup()

  render(
    <CaveBuilderShell
      state={state}
      translateStatus={translateStatus}
      onChoose={vi.fn()}
      onClose={vi.fn()}
      onConfirm={onConfirm}
    />,
  )

  const confirmation = screen.getByRole('button', { name: CONFIRM })

  await user.tab()

  expect(confirmation).toBeDisabled()
  expect(screen.getByRole('button', { name: CLOSE })).toHaveFocus()
  expect(onConfirm).not.toHaveBeenCalled()
})

it('presents the intact offer and forwards selection, confirmation and closure', async () => {
  const onChoose = vi.fn()
  const onConfirm = vi.fn()
  const onClose = vi.fn()
  const state = createStateStore<CaveBuilderShellState>({
    status: 'Choose an offer',
    canConfirm: false,
    offers: INTACT_VIEW,
    selectedIndex: undefined,
  })
  const user = userEvent.setup()

  render(
    <CaveBuilderShell
      state={state}
      translateStatus={translateStatus}
      onChoose={onChoose}
      onClose={onClose}
      onConfirm={onConfirm}
    />,
  )

  const offer = screen.getByRole('button', { name: OFFER_LABEL })

  await user.click(offer)

  expect(screen.getByRole('heading', { name: 'Town Hall' })).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent('Choose an offer')
  expect(onChoose).toHaveBeenCalledOnce()
  expect(onChoose).toHaveBeenCalledWith(CHOICE, OFFER_LABEL)
  expect(onConfirm).not.toHaveBeenCalled()

  act(() => {
    state.publish({
      ...state.read(),
      status: 'Offer ready',
      canConfirm: true,
      selectedIndex: CHOICE.offerIndex,
    })
  })

  await user.click(screen.getByRole('button', { name: CONFIRM }))
  await user.click(screen.getByRole('button', { name: CLOSE }))

  expect(offer).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('status')).toHaveTextContent('Offer ready')
  expect(onConfirm).toHaveBeenCalledOnce()
  expect(onClose).toHaveBeenCalledOnce()
})
