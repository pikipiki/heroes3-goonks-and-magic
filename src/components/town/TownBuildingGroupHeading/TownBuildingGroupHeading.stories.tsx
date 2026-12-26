import { TownBuildingGroupHeading } from './TownBuildingGroupHeading'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Groupe de bâtiments',
  component: TownBuildingGroupHeading,
  args: {
    label: 'Bâtiments disponibles',
    amount: 3,
  },
} satisfies Meta<typeof TownBuildingGroupHeading>

export default META

type Story = StoryObj<typeof META>

export const Groupe: Story = {}
