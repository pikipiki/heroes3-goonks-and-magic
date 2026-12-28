import { Box } from '../../../components/material/components.mjs'
import { readMessage } from '../../../i18n/messages'
import { CreatureDetailTabs } from './CreatureDetailTabs'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type {
  CreatureDetailTab,
  CreatureDetailTabsProps,
} from './CreatureDetailTabs.types'

function handleTabSelection(selectedTab: CreatureDetailTab): void {
  void selectedTab
}

const META = {
  title: 'Creature/CreatureDetailTabs',
  component: CreatureDetailTabs,
  args: {
    selected: 'description',
    label: readMessage('creatureDetail.sheet', 'en'),
    descriptionLabel: readMessage('creatureDetail.description', 'en'),
    statisticsLabel: readMessage('creatureDetail.experience', 'en'),
    onSelect: handleTabSelection,
  },
} satisfies Meta<typeof CreatureDetailTabs>

export default META

function renderTabs({
  selected,
  label,
  descriptionLabel,
  statisticsLabel,
  onSelect,
}: CreatureDetailTabsProps): ReactElement {
  return (
    <>
      <CreatureDetailTabs
        selected={selected}
        label={label}
        descriptionLabel={descriptionLabel}
        statisticsLabel={statisticsLabel}
        onSelect={onSelect}
      />
      <Box
        id="creature-tab-panel"
        role="tabpanel"
        aria-labelledby={`creature-tab-${selected}`}
      />
    </>
  )
}

export const STANDARD: StoryObj<typeof META> = {
  args: { selected: 'statistics' },
  render: renderTabs,
}
