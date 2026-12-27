import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { ExchangeToolbar } from './ExchangeToolbar'

const CLOSE_ACTION = {
  label: 'Fermer la bourse',
  disabled: true,
}

it('shows the close button only when provided', () => {
  const { rerender } = render(<ExchangeToolbar title="Bourse" />)
  const heading = screen.getByRole('heading', { level: 2, name: 'Bourse' })
  const absentClose = screen.queryByRole('button', {
    name: CLOSE_ACTION.label,
  })

  expect(heading).toBeInTheDocument()
  expect(absentClose).not.toBeInTheDocument()

  rerender(<ExchangeToolbar title="Bourse" close={CLOSE_ACTION} />)

  const closeButton = screen.getByRole('button', { name: CLOSE_ACTION.label })

  expect(closeButton).toBeDisabled()
})
