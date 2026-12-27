import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CommanderFactRow } from './CommanderFactRow'

it('renders the full and short label with the value', () => {
  render(<CommanderFactRow label="Attack" value="3" shortLabel="Atk" />)

  expect(screen.getByText('Attack')).toBeInTheDocument()
  expect(screen.getByText('Atk')).toBeInTheDocument()
  expect(screen.getByText('3')).toBeInTheDocument()
  expect(screen.getByText('Atk')).toHaveAttribute('title', 'Attack')
})

it('renders only the label when the short label is absent', () => {
  render(<CommanderFactRow label="Health" value="12" shortLabel={undefined} />)

  expect(screen.getByText('Health')).toBeInTheDocument()
  expect(screen.getByText('12')).toBeInTheDocument()
})
