import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { TownBuildingTile } from './TownBuildingTile'

it('selects the building by name and shows its summary', async () => {
  const onSelect = vi.fn()
  const user = userEvent.setup()
  const summaryText = 'Réduit le coût des constructions.'

  render(
    <TownBuildingTile
      buildingId={7}
      name="Hôtel de ville"
      summary={summaryText}
      artwork={<span>🏰</span>}
      caption={<small>Bâti</small>}
      onSelect={onSelect}
    />,
  )
  await user.click(screen.getByRole('button', { name: /Hôtel de ville/u }))

  expect(onSelect).toHaveBeenCalledOnce()
  expect(onSelect).toHaveBeenCalledWith(7)
  expect(screen.getByText(summaryText)).toBeVisible()
})
