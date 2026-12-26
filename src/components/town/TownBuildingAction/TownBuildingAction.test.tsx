import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TownBuildingAction } from './TownBuildingAction'

it('reflects the disabled prop on the building action', () => {
  const label = 'Construire'
  const { rerender } = render(
    <TownBuildingAction label={label} disabled={false} />,
  )

  expect(screen.getByRole('button', { name: label })).toBeEnabled()

  rerender(<TownBuildingAction label={label} disabled />)

  expect(screen.getByRole('button', { name: label })).toBeDisabled()
})
