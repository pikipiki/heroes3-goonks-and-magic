import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { OnlineInviteCandidates } from './OnlineInviteCandidates'

import type { OnlineInviteCandidateView } from './OnlineInviteCandidates.types'

const CANDIDATES: readonly OnlineInviteCandidateView[] = [
  {
    name: 'Aria',
    label: 'Inviter Aria',
    identifier: 'room-aria',
    disabled: false,
  },
  {
    name: 'Bram',
    label: 'Invitation en attente pour Bram',
    disabled: true,
  },
]

it('renders each invitation candidate with its action state', () => {
  render(<OnlineInviteCandidates candidates={CANDIDATES} />)

  const actionableButton = screen.getByRole('button', {
    name: 'Inviter Aria',
  })
  const pendingButton = screen.getByRole('button', {
    name: 'Invitation en attente pour Bram',
  })

  expect(actionableButton).toBeEnabled()
  expect(pendingButton).toBeDisabled()
  expect(actionableButton).toHaveAttribute('data-room-id', 'room-aria')
  expect(pendingButton).not.toHaveAttribute('data-room-id')
})
