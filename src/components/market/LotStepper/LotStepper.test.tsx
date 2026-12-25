import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { LotStepper } from './LotStepper'
import type { LotStepperProps } from './LotStepper.types'

const PROPS: LotStepperProps = {
  choice: { shown: '2', lots: 2, max: 10, blocked: false },
  label: 'Lots',
  lessLabel: 'Fewer lots',
  moreLabel: 'More lots',
  maxLabel: 'Max',
  onChange: vi.fn(),
  onType: vi.fn(),
  onLeave: vi.fn(),
}

it('steps, jumps to the maximum and reports what is typed', async () => {
  const user = userEvent.setup()

  render(<LotStepper {...PROPS} />)
  await user.click(screen.getByRole('button', { name: 'Fewer lots' }))
  await user.click(screen.getByRole('button', { name: 'More lots' }))
  await user.click(screen.getByRole('button', { name: 'Max' }))
  await user.type(screen.getByRole('spinbutton', { name: 'Lots' }), '5')
  await user.tab()

  expect(vi.mocked(PROPS.onChange).mock.calls).toEqual([[1], [3], [10]])
  expect(PROPS.onType).toHaveBeenCalledExactlyOnceWith('25')
  expect(PROPS.onLeave).toHaveBeenCalledOnce()
})

it('stops at both ends', () => {
  const only = { shown: '1', lots: 1, max: 1, blocked: false }

  render(<LotStepper {...PROPS} choice={only} />)

  expect(screen.getByRole('button', { name: 'Fewer lots' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'More lots' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Max' })).toBeDisabled()
})
