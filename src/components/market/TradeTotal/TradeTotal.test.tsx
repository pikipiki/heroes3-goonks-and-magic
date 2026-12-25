import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TradeTotal } from './TradeTotal'

const TOTAL = {
  give: { name: 'Wood', picture: './wood.png', amount: '4' },
  receive: { name: 'Mithril', picture: '', amount: '1' },
}

it('sums up the exchange, with a name when a picture is missing', () => {
  render(<TradeTotal label="Trade total" total={TOTAL} message="Choose" />)

  expect(
    screen.getByRole('status', { name: 'Trade total: 4 Wood → 1 Mithril' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Wood' })).toBeInTheDocument()
  expect(screen.getByText('Mithril')).toBeInTheDocument()
})

it('shows the message when there is nothing to sum up', () => {
  render(<TradeTotal label="Trade total" total={null} message="Choose" />)

  expect(screen.getByRole('status')).toHaveTextContent('Choose')
})
