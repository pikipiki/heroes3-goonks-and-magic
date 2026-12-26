import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TownBuildingEffect } from './TownBuildingEffect'

it('shows the building effect description as a visible paragraph', () => {
  const description = 'Recrute des créatures'

  render(<TownBuildingEffect description={description} />)

  expect(screen.getByRole('paragraph')).toHaveTextContent(description)
  expect(screen.getByText(description)).toBeVisible()
})
