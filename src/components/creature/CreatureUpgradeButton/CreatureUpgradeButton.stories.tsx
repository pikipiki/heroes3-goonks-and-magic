import { CreatureUpgradeButton } from './CreatureUpgradeButton'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  component: CreatureUpgradeButton,
  title: 'Creature/CreatureUpgradeButton',
} satisfies Meta<typeof CreatureUpgradeButton>

export default meta

type Story = StoryObj<typeof meta>

export const Available: Story = {
  args: {
    accessibleLabel: 'Upgrade creature',
    caption: 'Upgrade',
    identifier: 42,
    unavailable: false,
  },
}

export const Unavailable: Story = {
  args: {
    accessibleLabel: 'Upgrade creature',
    caption: 'Upgrade',
    identifier: 7,
    unavailable: true,
  },
}
