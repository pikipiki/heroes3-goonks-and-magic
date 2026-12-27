import { readMessage } from '../../../i18n/messages'
import { CreatureDetailTabs } from './CreatureDetailTabs'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { CreatureDetailTab } from './CreatureDetailTabs.types'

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

export const STANDARD: StoryObj<typeof META> = {
  args: { selected: 'statistics' },
}
