import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { PickerDialog } from './PickerDialog'

const LABELS = { title: 'Your castle', close: 'Close', back: 'Back' }

it('names its window and closes from the header and the footer', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()

  render(
    <PickerDialog
      open
      container={document.body}
      kind="castle"
      labels={LABELS}
      onClose={onClose}
    >
      Castles
    </PickerDialog>,
  )

  const dialog = screen.getByRole('dialog', { name: 'Your castle' })

  expect(dialog).toHaveAttribute('data-kind', 'castle')
  expect(dialog).toHaveTextContent('Castles')

  await user.click(screen.getByRole('button', { name: 'Close' }))
  await user.click(screen.getByRole('button', { name: 'Back' }))

  expect(onClose).toHaveBeenCalledTimes(2)
})
