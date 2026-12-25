import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { MenuButton } from './MenuButton'

it('opens a page and tells when it is busy', async () => {
  const user = userEvent.setup()
  const onPress = vi.fn()
  const { rerender } = render(
    <MenuButton name="save" label="Save" onPress={onPress} />,
  )
  const button = screen.getByRole('button', { name: 'Save' })

  await user.click(button)

  expect(onPress).toHaveBeenCalledOnce()

  rerender(
    <MenuButton name="save" label="Save" busy disabled onPress={onPress} />,
  )

  expect(button).toBeDisabled()
  expect(button).toHaveAttribute('aria-busy', 'true')
})

it('becomes a named switch and takes the focus on demand', () => {
  render(
    <MenuButton
      name="sound"
      label="Sound on"
      accessibleName="Sound"
      tone="primary"
      switchedOn
      focused
      onPress={vi.fn()}
    />,
  )

  const sound = screen.getByRole('switch', { name: 'Sound' })

  expect(sound).toBeChecked()
  expect(sound).toHaveFocus()
  expect(sound).toHaveTextContent('Sound on')
})
