import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HeroesDataTable } from './details'

it('renders a table row whose optional key is absent', () => {
  render(
    <HeroesDataTable
      label="Scores without identifiers"
      columns={[{ key: 'name', label: 'Hero' }]}
      rows={[{ name: 'Orrin' }]}
    />,
  )

  const table = screen.getByRole('table', {
    name: 'Scores without identifiers',
  })

  expect(
    within(table).getByRole('rowheader', { name: 'Orrin' }),
  ).toBeInTheDocument()
})
