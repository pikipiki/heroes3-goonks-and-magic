import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TownBuildingDock } from './TownBuildingDock'

it('shows the cost, disabled build action and the return button', () => {
  render(
    <TownBuildingDock
      backLabel="Back"
      action={{ kind: 'construction', label: 'Build', disabled: true }}
      costLabel="Construction cost"
      cost={[{ resourceKey: 'gold', amount: '500', label: 'Gold' }]}
    />,
  )

  expect(screen.getByText('500 Gold')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Build' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled()
})

it('suggests the prerequisite and can show only the return button', () => {
  const { rerender } = render(
    <TownBuildingDock
      backLabel="Back"
      action={{ kind: 'prerequisite', buildingId: 7, label: 'Go to Fort' }}
      cost={[]}
      costLabel={undefined}
    />,
  )

  expect(screen.getByRole('button', { name: 'Go to Fort' })).toBeEnabled()

  rerender(
    <TownBuildingDock
      backLabel="Back"
      action={undefined}
      cost={[]}
      costLabel={undefined}
    />,
  )

  expect(screen.getAllByRole('button')).toEqual([
    screen.getByRole('button', { name: 'Back' }),
  ])
})
