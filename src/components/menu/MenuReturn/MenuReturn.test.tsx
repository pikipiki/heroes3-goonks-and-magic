import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { MenuReturn } from './MenuReturn'

it('goes back to the previous page', async () => {
  const user = userEvent.setup()
  const onReturn = vi.fn()

  render(<MenuReturn label="Back" onReturn={onReturn} />)

  await user.click(screen.getByRole('button', { name: 'Back' }))

  expect(onReturn).toHaveBeenCalledOnce()
})
