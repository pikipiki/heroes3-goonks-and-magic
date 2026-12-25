import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { SessionRecoveryPage } from './SessionRecoveryPage'
import type { RecoveryInfo } from '../../browser/recovery-progress.mjs'

const SEARCHING: RecoveryInfo = {
  phase: 'opening',
  error: undefined,
  save: undefined,
  scenario: undefined,
  busy: true,
  canDismiss: true,
  requiresReload: false,
}

const dismiss = vi.fn()

function showRecovery(changes: Partial<RecoveryInfo>): void {
  const state = createStateStore({ ...SEARCHING, ...changes })

  render(
    <SessionRecoveryPage services={{ state, titleId: 'title', dismiss }} />,
  )
}

beforeEach(() => {
  dismiss.mockClear()
  localeSession.language = 'en'
})

it('tells what is happening and lets the player leave', async () => {
  const user = userEvent.setup()

  showRecovery({})

  expect(
    screen.getByRole('heading', { name: 'Resume your game' }),
  ).toHaveAttribute('id', 'title')
  expect(screen.getByRole('status')).toHaveTextContent(
    'Looking for the latest save on this device…',
  )

  await user.click(screen.getByRole('button', { name: 'Choose another game' }))

  expect(dismiss).toHaveBeenCalledOnce()
})

it('protects the name of the scenario from the browser translation', () => {
  showRecovery({ phase: 'ready', scenario: 'Arrogance' })

  expect(screen.getByRole('status')).toHaveTextContent('Arrogance')
  expect(screen.getByRole('status')).toHaveAttribute('translate', 'no')
})

it('offers to reload the game after a failure', () => {
  showRecovery({
    phase: 'failed',
    busy: false,
    error: 'Too long',
    requiresReload: true,
  })

  expect(screen.getByRole('status')).toHaveTextContent('Too long')
  expect(
    screen.getByRole('button', { name: 'Reload and return to menu' }),
  ).toBeEnabled()
})

it.each<Partial<RecoveryInfo>>([
  { phase: 'starting', canDismiss: false },
  { phase: 'done', busy: false },
])('has no button when the player cannot leave: %j', (changes) => {
  showRecovery(changes)

  expect(screen.queryByRole('button')).toBeNull()
})
