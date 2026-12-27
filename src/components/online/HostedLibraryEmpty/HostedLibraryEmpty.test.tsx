import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedLibraryEmpty } from './HostedLibraryEmpty'

it('displays the empty library message', () => {
  const message = 'Aucune partie mémorisée sur cet appareil.'

  render(<HostedLibraryEmpty message={message} />)

  expect(screen.getByText(message)).toBeInTheDocument()
  expect(screen.getByText(message)).toHaveAttribute('data-library-empty')
})
