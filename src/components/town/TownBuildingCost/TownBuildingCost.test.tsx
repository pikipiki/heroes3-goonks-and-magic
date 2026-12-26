import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TownBuildingCost } from './TownBuildingCost'

it('shows a ready icon with a labeled amount and name tooltip', () => {
  const iconUrl = '/assets/resources/gold.png'
  const rows = [
    {
      resourceKey: 'gold',
      amount: '1 000',
      label: 'Or',
      iconUrl,
    },
  ]

  render(<TownBuildingCost rows={rows} />)

  const costRow = screen.getByRole('img', { name: '1 000 Or' })
  const icon = within(costRow).getByAltText('')

  expect(costRow).toBeInTheDocument()
  expect(costRow).toHaveAttribute('title', 'Or')
  expect(costRow).toHaveTextContent('1 000')
  expect(icon).toHaveAttribute('src', iconUrl)
})

it('groups the amount and label without an icon', () => {
  const rows = [
    {
      resourceKey: 'wood',
      amount: '5',
      label: 'Bois',
    },
  ]

  render(<TownBuildingCost rows={rows} />)

  expect(screen.getByText('5 Bois')).toBeInTheDocument()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

it('omits the cost wrapper when there are no rows', () => {
  const { container } = render(<TownBuildingCost rows={[]} />)

  expect(container).toBeEmptyDOMElement()
})
