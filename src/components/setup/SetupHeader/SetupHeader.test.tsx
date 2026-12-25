import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { SetupHeader } from './SetupHeader'

it('announces the selection and closes the screen', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()

  render(
    <SetupHeader
      eyebrow="Heroes Goonk"
      title="Resume game"
      selection="Dragon Pass"
      closeLabel="Close"
      onClose={onClose}
    />,
  )

  expect(
    screen.getByRole('heading', { level: 1, name: 'Resume game' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Dragon Pass')).toHaveAttribute('aria-live', 'polite')

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(onClose).toHaveBeenCalledOnce()
})

it('keeps the screen open while its close button is held', () => {
  render(
    <SetupHeader
      eyebrow="Heroes Goonk"
      title="Resume game"
      selection="Dragon Pass"
      closeLabel="Close"
      closeDisabled
      onClose={vi.fn()}
    />,
  )

  expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled()
})
