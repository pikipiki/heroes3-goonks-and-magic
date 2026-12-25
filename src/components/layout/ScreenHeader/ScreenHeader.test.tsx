import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ScreenHeader } from './ScreenHeader'

const texts = {
  title: 'Campagnes',
  hint: 'Choisis une campagne.',
  closeLabel: 'Fermer',
}

it('names the screen and closes it once', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()

  render(<ScreenHeader {...texts} onClose={onClose} />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Campagnes' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Choisis une campagne.')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Fermer' }))

  expect(onClose).toHaveBeenCalledOnce()
})

it('accepts the class of its screen', () => {
  render(<ScreenHeader {...texts} className="campaigns" onClose={vi.fn()} />)

  expect(screen.getByRole('banner')).toHaveClass('ui-screen-header campaigns')
})
