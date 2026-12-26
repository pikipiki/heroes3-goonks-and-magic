import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CommanderMasteryRow } from './CommanderMasteryRow'

it('renders the name and an accessible action', async () => {
  const onAction = vi.fn()
  const user = userEvent.setup()
  const iconSlot = <span aria-hidden="true">★</span>
  const rankSlot = <span>2/5</span>
  const actionSlot = (
    <button type="button" onClick={onAction}>
      Améliorer
    </button>
  )

  render(
    <CommanderMasteryRow
      skillId={1}
      name="Attaque"
      icon={iconSlot}
      rank={rankSlot}
      action={actionSlot}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Améliorer' }))

  expect(screen.getByText('Attaque')).toBeInTheDocument()
  expect(screen.getByText('2/5')).toBeInTheDocument()
  expect(onAction).toHaveBeenCalledOnce()
})
