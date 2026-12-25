import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { MenuSelect } from './MenuSelect'

const CHOICES = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
]

it('announces the chosen option and its focus', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  const onEnter = vi.fn()
  const onLeave = vi.fn()

  render(
    <MenuSelect
      className="language-label"
      label="Language"
      choices={CHOICES}
      value="en"
      onEnter={onEnter}
      onLeave={onLeave}
      onChange={onChange}
    />,
  )

  await user.click(screen.getByRole('combobox', { name: 'Language' }))

  expect(onEnter).toHaveBeenCalled()

  await user.click(await screen.findByRole('option', { name: 'French' }))

  expect(onChange).toHaveBeenCalledExactlyOnceWith('fr')

  await user.tab()

  expect(onLeave).toHaveBeenCalled()
})

it('can be blocked', () => {
  render(
    <MenuSelect
      label="Language"
      choices={CHOICES}
      value="fr"
      disabled
      onChange={vi.fn()}
    />,
  )

  expect(screen.getByRole('combobox', { name: 'Language' })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
})
