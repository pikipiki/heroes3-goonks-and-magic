import { TownBuildingAction } from './TownBuildingAction'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Action de bâtiment',
  component: TownBuildingAction,
  args: { label: 'Construire', disabled: false },
} satisfies Meta<typeof TownBuildingAction>

export default META

type Story = StoryObj<typeof META>

export const Active: Story = {}

export const Disabled: Story = {
  args: { disabled: true },
}
