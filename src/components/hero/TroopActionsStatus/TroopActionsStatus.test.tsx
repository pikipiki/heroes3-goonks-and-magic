import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TroopActionsStatus } from './TroopActionsStatus'

it('shows the status message', () => {
  const message = 'Waiting for the game…'

  render(<TroopActionsStatus message={message} />)

  expect(screen.getByRole('status')).toHaveTextContent(message)
})

it('keeps an empty status mounted', () => {
  render(<TroopActionsStatus />)

  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})
