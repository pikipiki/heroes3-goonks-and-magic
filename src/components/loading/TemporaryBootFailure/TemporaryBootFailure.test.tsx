import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TemporaryBootFailure } from './TemporaryBootFailure'

it('retries temporary boot failure once', async () => {
  const message = 'Le chargement temporaire a échoué.'
  const retryLabel = 'Réessayer'
  const onRetry = vi.fn()
  const user = userEvent.setup()

  render(
    <TemporaryBootFailure
      message={message}
      retryLabel={retryLabel}
      onRetry={onRetry}
    />,
  )
  await user.click(screen.getByRole('button', { name: retryLabel }))

  expect(screen.getByText(message)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: retryLabel })).toBeInTheDocument()
  expect(onRetry).toHaveBeenCalledOnce()
})
