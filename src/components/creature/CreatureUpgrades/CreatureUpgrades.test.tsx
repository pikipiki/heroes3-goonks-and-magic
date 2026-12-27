import { render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { CreatureUpgrades } from './CreatureUpgrades'

it('preserves the portrait, price and the native upgrade marker', () => {
  const paintCanvas = vi.fn()

  render(
    <CreatureUpgrades
      heading="Upgrade this stack"
      totalCost="Total cost"
      options={[
        {
          identifier: 2,
          unitLabel: 'Halberdier × 12',
          accessibleLabel: 'Upgrade to Halberdier',
          caption: 'Upgrade',
          unavailable: false,
          portrait: {
            kind: 'canvas',
            creatureId: '2',
            creatureKey: '',
            label: 'Halberdier',
          },
          prices: [
            { name: 'Gold', picture: '/gold.webp', amount: '300' },
            { name: 'Wood', picture: '', amount: '2' },
          ],
        },
      ]}
      paintCanvas={paintCanvas}
    />,
  )

  const choice = screen.getByRole('article')
  const upgrade = within(choice).getByRole('button', {
    name: 'Upgrade to Halberdier',
  })

  expect(
    screen.getByRole('heading', { name: 'Upgrade this stack' }),
  ).toBeVisible()
  expect(within(choice).getByRole('img', { name: 'Halberdier' })).toBeVisible()
  expect(within(choice).getByRole('img', { name: 'Gold' })).toBeVisible()
  expect(within(choice).getByText('300')).toBeVisible()
  expect(within(choice).getByText('Wood')).toBeVisible()
  expect(upgrade).toHaveAttribute('data-upgrade', '2')
  expect(upgrade).toBeEnabled()
  expect(paintCanvas).toHaveBeenCalledOnce()
})
