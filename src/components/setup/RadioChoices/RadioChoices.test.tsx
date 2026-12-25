import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { RadioChoices } from './RadioChoices'

const CHOICES = [
  { value: 1, label: 'On' },
  { value: 0, label: 'Off' },
]

it('checks nothing until a value is known, then returns the choice', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(
    <RadioChoices
      className="wog-rule-choices"
      labelledBy="title"
      choices={CHOICES}
      value={undefined}
      onChoose={onChoose}
    />,
  )

  expect(screen.queryByRole('radio', { checked: true })).toBeNull()

  const offChoice = screen.getByRole('radio', { name: 'Off' })

  await user.click(offChoice)

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(0, offChoice)
})
