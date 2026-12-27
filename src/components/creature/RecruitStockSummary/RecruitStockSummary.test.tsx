import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { RecruitStockSummary } from './RecruitStockSummary'

it('renders the supplied label and zero count', () => {
  render(<RecruitStockSummary stockLabel="Stock restant" availableCount={0} />)

  expect(screen.getByRole('article')).toHaveClass('recruit-stock')
  expect(screen.getByText('Stock restant')).toBeInTheDocument()
  expect(screen.getByText('0')).toBeInTheDocument()
})

it('renders the supplied label and positive count', () => {
  render(
    <RecruitStockSummary
      stockLabel="Créatures disponibles"
      availableCount={7}
    />,
  )

  expect(screen.getByText('Créatures disponibles')).toBeInTheDocument()
  expect(screen.getByText('7')).toBeInTheDocument()
})
