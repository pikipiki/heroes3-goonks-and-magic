import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { BattleResultPage } from './BattleResultPage'
import type { BattleResultState } from '../../browser/battle-result.mjs'

const victory: BattleResultState = {
  report: {
    won: true,
    description: 'Glorious {battle}',
    sides: [
      {
        name: 'Sylvia',
        winner: true,
        losses: [{ id: 0, name: 'Pikeman', count: 3 }],
      },
      { name: 'Orrin', winner: false },
    ],
  },
  confirming: false,
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('shows the losses of both sides and confirms the result', async () => {
  const user = userEvent.setup()
  const confirm = vi.fn()
  const state = createStateStore(victory)

  render(<BattleResultPage services={{ state, titleId: 'result', confirm }} />)

  expect(screen.getByRole('heading', { name: 'Victory' })).toBeInTheDocument()
  expect(screen.getByText('Glorious battle')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Pikeman' })).toBeInTheDocument()
  expect(screen.getByText('Attacker losses')).toBeInTheDocument()
  expect(screen.getByText('Defender losses')).toBeInTheDocument()
  expect(screen.getByText('No casualties')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: '✓ Confirm' }))

  expect(confirm).toHaveBeenCalledOnce()
})

it('shows a defeat while the confirmation is sent', () => {
  const state = createStateStore({
    report: { ...victory.report, won: false },
    confirming: true,
  })

  render(
    <BattleResultPage
      services={{ state, titleId: 'result', confirm: vi.fn() }}
    />,
  )

  expect(screen.getByRole('heading', { name: 'Defeat' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '✓ Confirm' })).toBeDisabled()
})
