import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { AdventureLoadingMessage } from './AdventureLoadingMessage'

it('shows the message and names the progress bar', () => {
  const message = 'Chargement de l’aventure…'

  render(<AdventureLoadingMessage message={message} />)

  expect(screen.getByText(message)).toBeInTheDocument()
  expect(screen.getByRole('progressbar', { name: message })).toBeInTheDocument()
})
