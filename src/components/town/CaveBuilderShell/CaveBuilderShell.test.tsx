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
  actions: [],
  intro: [{ text: 'Two demolitions remaining' }],
  buildings: [
    {
      name: 'Town Hall',
      lines: [{ text: 'Costs 500 gold' }],
      actions: [{ choice: CHOICE, enabled: true, label: OFFER_LABEL }],
    },
  ],
}

function translateStatus(status: string): string {
  return status
}

it('attaches and cleans up the native body while confirmation is disabled', async () => {
  const detachBody = vi.fn()
  const attachBody = vi.fn(() => detachBody)
  const onConfirm = vi.fn()
  const state = createStateStore<CaveBuilderShellState>({
    status: 'Choose an offer',
    canConfirm: false,
    selectedIndex: undefined,
  })
  const user = userEvent.setup()

  const { unmount } = render(
    <CaveBuilderShell
      state={state}
      attachBody={attachBody}
      translateStatus={translateStatus}
      onChoose={vi.fn()}
      onClose={vi.fn()}
      onConfirm={onConfirm}
    />,
  )
  const confirmation = screen.getByRole('button', { name: CONFIRM })

  await user.tab()

  expect(attachBody).toHaveBeenCalledOnce()
  expect(attachBody).toHaveBeenCalledWith(expect.any(HTMLDivElement))
  expect(detachBody).not.toHaveBeenCalled()
  expect(confirmation).toBeDisabled()
  expect(screen.getByRole('button', { name: CLOSE })).toHaveFocus()
  expect(onConfirm).not.toHaveBeenCalled()

  unmount()

  expect(detachBody).toHaveBeenCalledOnce()
})

it('presents the intact offer and forwards selection, confirmation and closure', async () => {
  const detachBody = vi.fn()
  const attachBody = vi.fn(() => detachBody)
  const onChoose = vi.fn()
  const onConfirm = vi.fn()
  const onClose = vi.fn()
  const state = createStateStore<CaveBuilderShellState>({
    status: 'Choose an offer',
    canConfirm: false,
    intactView: INTACT_VIEW,
    selectedIndex: undefined,
  })
  const user = userEvent.setup()

  render(
    <CaveBuilderShell
      state={state}
      attachBody={attachBody}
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
  expect(attachBody).not.toHaveBeenCalled()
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
