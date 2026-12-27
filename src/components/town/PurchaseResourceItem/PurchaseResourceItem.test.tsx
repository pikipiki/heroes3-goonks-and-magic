import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { PurchaseResourceItem } from './PurchaseResourceItem'

const ICON_SOURCE = '/img/gold.png'

it('renders a named resource without an icon', () => {
  render(
    <PurchaseResourceItem
      resourceKey="gold"
      resourceLabel="Or"
      quantityLabel="125"
      iconSource={undefined}
    />,
  )

  expect(screen.getByRole('listitem', { name: 'Or' })).toBeInTheDocument()
  expect(screen.getByText('125')).toBeInTheDocument()
})

it('renders a named resource with an icon', () => {
  render(
    <PurchaseResourceItem
      resourceKey="gold"
      resourceLabel="Or"
      quantityLabel="125"
      iconSource={ICON_SOURCE}
    />,
  )

  expect(screen.getByRole('listitem', { name: 'Or' })).toBeInTheDocument()
  expect(screen.getByText('125')).toBeInTheDocument()
})
