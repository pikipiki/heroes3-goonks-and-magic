import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ToggleSetting } from './ToggleSetting'

it('describes the setting and announces the new choice', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()

  render(
    <ToggleSetting
      label="One-click movement"
      help="Leaves at once."
      picture="fly.png"
      checked={false}
      onChange={onChange}
    />,
  )

  const setting = screen.getByRole('checkbox', { name: 'One-click movement' })

  expect(setting).toHaveAccessibleDescription('Leaves at once.')

  await user.click(setting)

  expect(onChange).toHaveBeenCalledExactlyOnceWith(true)
})

it('stays readable while it is disabled', () => {
  render(
    <ToggleSetting
      label="Loss estimates"
      help="Shown before an attack."
      checked
      disabled
      onChange={vi.fn()}
    />,
  )

  expect(
    screen.getByRole('checkbox', { name: 'Loss estimates' }),
  ).toBeDisabled()
  expect(screen.getByText('Shown before an attack.')).toBeVisible()
})
