import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CaveBuilderLauncher } from './CaveBuilderLauncher'

it('opens the builder once from the launcher', async () => {
  const onOpen = vi.fn()
  const user = userEvent.setup()

  render(<CaveBuilderLauncher onOpen={onOpen} />)
  await user.click(
    screen.getByRole('button', { name: /^(Builder|Bâtisseur)$/u }),
  )

  expect(onOpen).toHaveBeenCalledOnce()
})
