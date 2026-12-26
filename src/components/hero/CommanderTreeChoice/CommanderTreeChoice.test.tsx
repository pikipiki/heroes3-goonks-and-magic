import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CommanderTreeChoice } from './CommanderTreeChoice'

it('renders the selected choice and reports its id', async () => {
  const onChoose = vi.fn()
  const user = userEvent.setup()
  const label = 'Choisir cette capacité'

  render(
    <CommanderTreeChoice
      choiceId={7}
      label={label}
      selected
      onChoose={onChoose}
    />,
  )
  await user.click(screen.getByRole('button', { name: label }))

  expect(screen.getByRole('button', { name: label })).toHaveAttribute(
    'data-tree-choose',
    '7',
  )
  expect(screen.getByRole('button', { name: label })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(onChoose).toHaveBeenCalledOnce()
  expect(onChoose).toHaveBeenCalledWith(7)
})
