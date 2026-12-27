import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { RecruitCreaturePrice } from './RecruitCreaturePrice'

it('renders label and prices with and without icon or rows', () => {
  const { rerender } = render(
    <RecruitCreaturePrice
      label="Recruter"
      prices={[{ amount: '100', name: 'Or', picture: '/gold.png' }]}
    />,
  )

  expect(screen.getByText('Recruter')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Or' })).toHaveAttribute(
    'src',
    '/gold.png',
  )
  expect(screen.getByText('100')).toBeInTheDocument()

  rerender(
    <RecruitCreaturePrice
      label="Recruter"
      prices={[{ amount: '50', name: 'Bois', picture: '' }]}
    />,
  )

  expect(screen.getByText('Bois')).toBeInTheDocument()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.getByText('50')).toBeInTheDocument()

  rerender(<RecruitCreaturePrice label="Recruter" prices={[]} />)

  expect(screen.getByText('Recruter')).toBeInTheDocument()
  expect(screen.queryByText('50')).not.toBeInTheDocument()
})
