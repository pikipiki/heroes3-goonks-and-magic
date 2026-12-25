import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ResourceChoices } from './ResourceChoices'

const WOOD = {
  id: 0,
  name: 'Wood',
  label: 'Wood 9.9k',
  exactLabel: 'Wood · 9999',
  picture: '',
  stock: '9.9k',
  chosen: true,
  blocked: false,
}

const GOLD = {
  ...WOOD,
  id: 6,
  name: 'Gold',
  label: 'Gold',
  exactLabel: 'Gold',
  stock: '',
  chosen: false,
  blocked: true,
}

it('names each resource with its shown stock and gives the choice', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  render(
    <ResourceChoices
      side="give"
      title="You give"
      tiles={[WOOD, GOLD]}
      attach={() => vi.fn()}
      onChoose={onChoose}
    />,
  )

  const wood = screen.getByRole('button', { name: 'Wood 9.9k' })

  await user.click(wood)

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(WOOD.id)
  expect(screen.getByRole('region', { name: 'You give' })).toBeInTheDocument()
  expect(wood).toHaveAttribute('aria-pressed', 'true')
  expect(wood).toHaveAttribute('title', 'Wood · 9999')
  expect(screen.getByRole('button', { name: 'Gold' })).toBeDisabled()
})
