import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ExchangeRouteLine } from './ExchangeRouteLine'

it('shows a swap route with its place label', () => {
  render(
    <ExchangeRouteLine
      sourceName="Alice"
      destinationName="Bob"
      direction="swap"
      placeLabel="Marché"
    />,
  )

  expect(screen.getByText('Alice')).toBeInTheDocument()
  expect(screen.getByText('Bob')).toBeInTheDocument()
  expect(screen.getByText('⇄')).toHaveAttribute('aria-hidden', 'true')
  expect(screen.getByText(/Marché/u)).toHaveTextContent('· Marché')
})

it('shows a transfer route without a place label', () => {
  render(
    <ExchangeRouteLine
      sourceName="Alice"
      destinationName="Bob"
      direction="transfer"
      placeLabel={undefined}
    />,
  )

  expect(screen.getByText('→')).toHaveAttribute('aria-hidden', 'true')
  expect(screen.queryByText(/·/u)).not.toBeInTheDocument()
})
