import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { RadioSetting } from './RadioSetting'

const CHOICES = [
  { value: 0, label: 'Easy', icon: './web/h3-theme/adventure-map.svg' },
  { value: 1, label: 'Normal' },
]

it('shows the current choice and returns another one', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(
    <RadioSetting
      title="Difficulty"
      choices={CHOICES}
      value={1}
      help="The classic challenge"
      onChoose={onChoose}
    />,
  )

  expect(screen.getByRole('radiogroup', { name: 'Difficulty' })).toBeVisible()
  expect(screen.getByRole('radio', { name: 'Normal' })).toBeChecked()
  expect(screen.getByText('The classic challenge')).toBeVisible()

  await user.click(screen.getByRole('radio', { name: 'Easy' }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(0)
})

it('locks every choice at once', () => {
  render(
    <RadioSetting
      title="Difficulty"
      choices={CHOICES}
      value={0}
      disabled
      onChoose={vi.fn()}
    />,
  )

  for (const choice of screen.getAllByRole('radio')) {
    expect(choice).toBeDisabled()
  }
})
