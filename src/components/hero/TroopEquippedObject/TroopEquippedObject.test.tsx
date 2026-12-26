import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TroopEquippedObject } from './TroopEquippedObject'

const ARTWORK = <span>Artwork</span>

it('renders the description and delegates removal', async () => {
  const onRemove = vi.fn()
  const user = userEvent.setup()

  render(
    <TroopEquippedObject
      name="Lancier"
      description="Description visible."
      removeLabel="Retirer"
      artwork={ARTWORK}
      removeDisabled={false}
      onRemove={onRemove}
    />,
  )
  await user.click(screen.getByRole('button', { name: 'Retirer' }))

  expect(screen.getByText('Description visible.')).toBeInTheDocument()
  expect(onRemove).toHaveBeenCalledOnce()
})

it('disables the removal button when requested', () => {
  const onRemove = vi.fn()

  render(
    <TroopEquippedObject
      name="Lancier"
      description="Description visible."
      removeLabel="Retirer"
      artwork={ARTWORK}
      removeDisabled
      onRemove={onRemove}
    />,
  )

  expect(screen.getByRole('button', { name: 'Retirer' })).toBeDisabled()
})
