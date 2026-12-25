import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { createRef } from 'react'
import { expect, it, vi } from 'vitest'
import { DialogHeader } from './DialogHeader'

it('names the window and closes it', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  const titleRef = createRef<HTMLHeadingElement>()

  render(
    <DialogHeader
      title="Game menu"
      titleId="menu-title"
      titleRef={titleRef}
      closeLabel="Close"
      onClose={onClose}
    />,
  )

  const title = screen.getByRole('heading', { level: 2, name: 'Game menu' })

  expect(titleRef.current).toBe(title)

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(onClose).toHaveBeenCalledOnce()
})
