import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { AimPanel } from './AimPanel'
import type { AimPanelLabels } from './AimPanel.types'

const LABELS: AimPanelLabels = {
  title: 'Archer attacks Ogre',
  losses: 'Expected enemy losses: −2–3',
  side: 'Side 1 of 4',
  previous: 'Previous side',
  next: 'Next side',
  cancel: 'Cancel',
  attack: 'Attack',
}

it('names the attack and changes the side', async () => {
  const user = userEvent.setup()
  const onStep = vi.fn()

  render(<AimPanel labels={LABELS} onStep={onStep} />)

  expect(
    screen.getByRole('group', { name: 'Archer attacks Ogre' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Expected enemy losses: −2–3')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Attack' })).toHaveAttribute(
    'data-ui',
    'battle-action',
  )
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute(
    'data-ui',
    'battle-aim-cancel',
  )

  await user.click(screen.getByRole('button', { name: 'Next side' }))
  await user.click(screen.getByRole('button', { name: 'Previous side' }))

  expect(onStep.mock.calls).toEqual([[1], [-1]])
})

it('shows neither side nor losses when there is none', () => {
  const labels = { ...LABELS, side: '', losses: '' }

  render(<AimPanel labels={labels} onStep={vi.fn()} />)

  expect(screen.getAllByRole('button')).toHaveLength(2)
  expect(screen.queryByText('Side 1 of 4')).not.toBeInTheDocument()
})
