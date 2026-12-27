import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { CreatureUpgradeButton } from './CreatureUpgradeButton'

test('renders an available upgrade button', (): void => {
  render(
    <CreatureUpgradeButton
      accessibleLabel="Upgrade creature"
      caption="Upgrade"
      identifier={42}
      unavailable={false}
    />,
  )

  const upgradeButton = screen.getByRole('button', { name: 'Upgrade creature' })

  expect(upgradeButton).toBeEnabled()
  expect(upgradeButton).toHaveAttribute('data-mui-component', 'Button')
  expect(upgradeButton).toHaveAttribute('data-upgrade', '42')
})

test('renders an unavailable upgrade button', (): void => {
  render(
    <CreatureUpgradeButton
      accessibleLabel="Upgrade creature"
      caption="Upgrade"
      identifier={7}
      unavailable
    />,
  )

  const upgradeButton = screen.getByRole('button', { name: 'Upgrade creature' })

  expect(upgradeButton).toBeDisabled()
  expect(upgradeButton).toHaveAttribute('data-mui-component', 'Button')
  expect(upgradeButton).toHaveAttribute('data-upgrade', '7')
})
