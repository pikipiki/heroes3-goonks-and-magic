import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CheatCard } from './CheatCard'

const CHEAT = {
  cheatId: 2,
  title: 'Reveal the map',
  help: 'Reveals the map for your player.',
  code: 'vcmimap',
  applyLabel: 'Apply',
}

it('applies the code', async () => {
  const user = userEvent.setup()
  const onApply = vi.fn()

  render(<CheatCard {...CHEAT} obstacle={null} onApply={onApply} />)

  await user.click(
    screen.getByRole('button', { name: 'Apply : Reveal the map' }),
  )

  expect(onApply).toHaveBeenCalledOnce()
})

it('shows why the code is blocked', () => {
  render(<CheatCard {...CHEAT} obstacle="Select a hero." onApply={vi.fn()} />)

  const button = screen.getByRole('button', {
    name: 'Apply : Reveal the map. Select a hero.',
  })

  expect(button).toBeDisabled()
  expect(button).toHaveTextContent('Select a hero.')
})
