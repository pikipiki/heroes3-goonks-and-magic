import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TownBuildingGroupHeading } from './TownBuildingGroupHeading'

it('renders the label and amount in the heading', () => {
  render(<TownBuildingGroupHeading label="Available buildings" amount={3} />)

  const heading = screen.getByRole('heading', {
    name: 'Available buildings 3',
  })
  const count = within(heading).getByText('3')

  expect(heading).toBeInTheDocument()
  expect(count).toHaveClass('building-count')
})

it('renders zero as the amount', () => {
  render(<TownBuildingGroupHeading label="Locked buildings" amount={0} />)

  const heading = screen.getByRole('heading', {
    name: 'Locked buildings 0',
  })
  const count = within(heading).getByText('0')

  expect(heading).toBeInTheDocument()
  expect(count).toHaveClass('building-count')
})
