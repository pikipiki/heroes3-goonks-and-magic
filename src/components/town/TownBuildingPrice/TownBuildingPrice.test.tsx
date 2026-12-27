import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import TownBuildingPrice from './TownBuildingPrice'
import type { TownBuildingCostRow } from '../TownBuildingCost/TownBuildingCost.types'

it('affiche le prix de construction avec son étiquette', () => {
  const label = 'Coût du bâtiment'
  const rows: readonly TownBuildingCostRow[] = [
    { resourceKey: 'wood', amount: '10', label: 'Bois' },
  ]

  render(<TownBuildingPrice kind="construction" label={label} rows={rows} />)

  const priceElement = screen.getByLabelText(label)
  const labelElement = screen.getByText(label, { selector: 'small' })
  const rowElement = screen.getByText('10 Bois')

  expect(priceElement).toHaveClass('building-price')
  expect(priceElement).toContainElement(labelElement)
  expect(priceElement).toContainElement(rowElement)
})

it('affiche le prix d’amélioration avec un bouton désactivé', () => {
  const label = 'Maison de ville'
  const resultLabel = 'Niveau suivant'
  const actionLabel = 'Améliorer'
  const rows: readonly TownBuildingCostRow[] = [
    { resourceKey: 'wood', amount: '10', label: 'Bois' },
  ]

  render(
    <TownBuildingPrice
      kind="improvement"
      label={label}
      rows={rows}
      resultLabel={resultLabel}
      actionLabel={actionLabel}
      disabled
    />,
  )

  const headingElement = screen.getByRole('heading', { level: 4, name: label })
  const resultElement = screen.getByText(resultLabel)
  const rowElement = screen.getByText('10 Bois')
  const actionElement = screen.getByRole('button', { name: actionLabel })

  expect(headingElement).toBeInTheDocument()
  expect(resultElement).toBeInTheDocument()
  expect(rowElement).toBeInTheDocument()
  expect(actionElement).toBeDisabled()
  expect(actionElement).toHaveAttribute('type', 'button')
  expect(actionElement).toHaveAttribute('data-building-improve')
})

it('affiche le prix d’amélioration avec un bouton actif', () => {
  const label = 'Maison de ville'
  const resultLabel = 'Niveau suivant'
  const actionLabel = 'Améliorer'
  const rows: readonly TownBuildingCostRow[] = [
    { resourceKey: 'wood', amount: '10', label: 'Bois' },
  ]

  render(
    <TownBuildingPrice
      kind="improvement"
      label={label}
      rows={rows}
      resultLabel={resultLabel}
      actionLabel={actionLabel}
      disabled={false}
    />,
  )

  const rowElement = screen.getByText('10 Bois')
  const actionElement = screen.getByRole('button', { name: actionLabel })

  expect(rowElement).toBeInTheDocument()
  expect(actionElement).toBeEnabled()
  expect(actionElement).toHaveClass('primary')
})
