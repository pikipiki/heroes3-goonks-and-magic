import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import { CounterSetting } from './CounterSetting'
import type { ReactNode } from 'react'

function PlayerCounter(): ReactNode {
  const [value, setValue] = useState(7)

  return (
    <CounterSetting
      name="players"
      title="Players on the new map"
      unit="New map players"
      lessLabel="Fewer players"
      moreLabel="More players"
      value={value}
      lowest={2}
      highest={8}
      onChange={setValue}
    />
  )
}

it('moves one step at a time', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()

  render(
    <CounterSetting
      name="players"
      title="Players on the new map"
      unit="New map players"
      lessLabel="Fewer players"
      moreLabel="More players"
      value={4}
      lowest={2}
      highest={8}
      onChange={onChange}
    />,
  )

  expect(screen.getByRole('status')).toHaveTextContent('4New map players')

  await user.click(screen.getByRole('button', { name: 'Fewer players' }))
  await user.click(screen.getByRole('button', { name: 'More players' }))

  expect(onChange.mock.calls).toEqual([[3], [5]])
})

it.each([
  { value: 2, stopped: 'Fewer players', open: 'More players' },
  { value: 8, stopped: 'More players', open: 'Fewer players' },
])('stops at its limit of $value', ({ value, stopped, open }) => {
  render(
    <CounterSetting
      name="players"
      title="Players on the new map"
      unit="New map players"
      lessLabel="Fewer players"
      moreLabel="More players"
      value={value}
      lowest={2}
      highest={8}
      onChange={vi.fn()}
    />,
  )

  expect(screen.getByRole('button', { name: stopped })).toBeDisabled()
  expect(screen.getByRole('button', { name: open })).toBeEnabled()
})

it('keeps the keyboard focus in the setting at its limit', async () => {
  const user = userEvent.setup()

  render(<PlayerCounter />)

  await user.click(screen.getByRole('button', { name: 'More players' }))

  expect(screen.getByRole('status')).toHaveTextContent('8New map players')
  expect(
    screen.getByRole('region', { name: 'Players on the new map' }),
  ).toHaveFocus()
})
