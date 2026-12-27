import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { RecruitAmountSummary } from './RecruitAmountSummary'
import { readMessage } from '../../../i18n/messages'

it('shows total and free amount without optional labels', () => {
  render(
    <RecruitAmountSummary totalLabel="Total" freeLabel="Free" prices={[]} />,
  )

  expect(screen.getByText('Total')).toBeInTheDocument()
  expect(screen.getByText('Free')).toBeInTheDocument()
  expect(screen.queryByText('Unavailable')).not.toBeInTheDocument()
})

it('shows only loading label when provided', () => {
  render(
    <RecruitAmountSummary
      totalLabel="Total"
      freeLabel="Free"
      loadingLabel="Loading"
      unavailableLabel="Unavailable"
      prices={[
        {
          resourceKey: 'gold',
          resourceLabel: 'Gold',
          quantityLabel: '10',
          iconSource: 'gold.png',
        },
      ]}
    />,
  )

  expect(screen.getByText('Loading')).toBeInTheDocument()
  expect(screen.queryByText('Total')).not.toBeInTheDocument()
  expect(screen.queryByText('Free')).not.toBeInTheDocument()
  expect(screen.queryByText('Unavailable')).not.toBeInTheDocument()
  expect(screen.queryByRole('img', { name: 'Gold' })).not.toBeInTheDocument()
})

it('renders resource prices and unavailable label', () => {
  const iconPrice = {
    resourceKey: 'gold',
    resourceLabel: 'Gold',
    quantityLabel: '10',
    iconSource: 'gold.png',
  }
  const textPrice = {
    resourceKey: 'wood',
    resourceLabel: 'Wood',
    quantityLabel: '5',
  }

  render(
    <RecruitAmountSummary
      totalLabel="Total"
      freeLabel="Free"
      unavailableLabel="Unavailable"
      prices={[iconPrice, textPrice]}
    />,
  )

  expect(screen.getByRole('img', { name: 'Gold' })).toHaveAttribute(
    'src',
    'gold.png',
  )
  expect(screen.getByRole('img', { name: 'Gold' })).toHaveAttribute(
    'width',
    '16',
  )
  expect(screen.getByText('Total')).toBeInTheDocument()
  expect(screen.getByText('Wood')).toBeInTheDocument()
  expect(screen.getByText('10')).toBeInTheDocument()
  expect(screen.getByText('5')).toBeInTheDocument()
  expect(screen.getByText('Unavailable')).toBeInTheDocument()
  expect(screen.queryByText('Free')).not.toBeInTheDocument()
})

it('renders French free cost and resource labels as readable text', () => {
  const freeLabel = readMessage('recruitment.freeTotal', 'fr')
  const resourceLabel = 'Mithril & <Ore>'
  const prices = [{ resourceKey: 'mithril', resourceLabel, quantityLabel: '6' }]
  const { rerender } = render(
    <RecruitAmountSummary
      totalLabel="Total"
      freeLabel={freeLabel}
      prices={[]}
    />,
  )

  expect(screen.getByText('Gratuit')).toBeInTheDocument()

  rerender(
    <RecruitAmountSummary
      totalLabel="Total"
      freeLabel={freeLabel}
      prices={prices}
    />,
  )

  expect(screen.getByText(resourceLabel)).toBeInTheDocument()
  expect(screen.getByText('6')).toBeInTheDocument()
})
