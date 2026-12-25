import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { ResourcePrices } from './ResourcePrices'

it('names a resource with its picture, or in words without one', () => {
  render(
    <ResourcePrices
      prices={[
        { name: 'Wood', picture: '', amount: '3' },
        { name: 'Gold', picture: '/gold.png', amount: '12 500' },
      ]}
      freeLabel="Free"
    />,
  )

  expect(screen.getByText('Wood')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Gold' })).toBeInTheDocument()
  expect(screen.getByText('12 500')).toBeInTheDocument()
  expect(screen.queryByText('Free')).not.toBeInTheDocument()
})

it('says when nothing has to be paid', () => {
  render(<ResourcePrices prices={[]} freeLabel="Free" />)

  expect(screen.getByText('Free')).toBeInTheDocument()
})
