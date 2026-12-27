import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HostedLibraryTitle } from './HostedLibraryTitle'

it('renders the library heading with level three', () => {
  const label = 'Mes parties'

  render(<HostedLibraryTitle label={label} />)

  const heading = screen.getByRole('heading', { name: label, level: 3 })

  expect(heading).toBeInTheDocument()
  expect(heading).toHaveAttribute('tabindex', '-1')
})
