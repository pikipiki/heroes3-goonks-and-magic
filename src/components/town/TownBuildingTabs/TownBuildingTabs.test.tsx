import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TownBuildingTabs } from './TownBuildingTabs'

import type { TownBuildingTabOption } from './TownBuildingTabs.types'

describe('TownBuildingTabs', () => {
  it('renders tabs and changes orientation', () => {
    const buildingItems: readonly TownBuildingTabOption[] = [
      { status: 'unbuilt', label: 'Unbuilt', count: 2 },
      { status: 'built', label: 'Built', count: 5 },
    ]
    const { rerender } = render(
      <TownBuildingTabs
        landscape
        label="Building tabs"
        selected="unbuilt"
        items={buildingItems}
      />,
    )
    const tablist = screen.getByRole('tablist', { name: 'Building tabs' })
    const unbuiltTab = within(tablist).getByRole('tab', { name: 'Unbuilt 2' })
    const builtTab = within(tablist).getByRole('tab', { name: 'Built 5' })

    expect(tablist).toHaveClass('MuiTabs-vertical')
    expect(unbuiltTab).toHaveAttribute(
      'aria-controls',
      'construction-building-list',
    )
    expect(unbuiltTab).toHaveAttribute('aria-selected', 'true')
    expect(builtTab).toHaveAttribute('aria-selected', 'false')

    rerender(
      <TownBuildingTabs
        landscape={false}
        label="Building tabs"
        selected="unbuilt"
        items={buildingItems}
      />,
    )

    const horizontalTablist = screen.getByRole('tablist', {
      name: 'Building tabs',
    })
    const horizontalTab = within(horizontalTablist).getByRole('tab', {
      name: 'Unbuilt 2',
    })

    expect(horizontalTablist).not.toHaveClass('MuiTabs-vertical')
    expect(horizontalTab).toHaveAttribute('aria-selected', 'true')
  })
})
