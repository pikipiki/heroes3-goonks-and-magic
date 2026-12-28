import { Box } from '../../../components/material/components.mjs'

import { TownBuildingTabs } from './TownBuildingTabs'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { TownBuildingTabsProps } from './TownBuildingTabs.types'

function TownBuildingTabsStory({
  landscape,
  label,
  selected,
  items,
}: TownBuildingTabsProps): ReactElement {
  return (
    <>
      <TownBuildingTabs
        landscape={landscape}
        label={label}
        selected={selected}
        items={items}
      />
      <Box
        role="tabpanel"
        id="construction-building-list"
        aria-labelledby={`building-tab-${selected}`}
      />
    </>
  )
}

const META: Meta<typeof TownBuildingTabs> = {
  component: TownBuildingTabs,
}

export default META

export const Default: StoryObj<typeof TownBuildingTabs> = {
  args: {
    landscape: false,
    label: 'Building tabs',
    selected: 'unbuilt',
    items: [
      { status: 'unbuilt', label: 'Unbuilt', count: 2 },
      { status: 'built', label: 'Built', count: 5 },
    ],
  },
  render: TownBuildingTabsStory,
}
