import { TownBuildingCost } from './TownBuildingCost'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Coût du bâtiment',
  component: TownBuildingCost,
  args: {
    rows: [
      {
        resourceKey: 'gold',
        amount: '1 000',
        label: 'Or',
        iconUrl: '/assets/resources/gold.png',
      },
      {
        resourceKey: 'wood',
        amount: '5',
        label: 'Bois',
      },
    ],
  },
} satisfies Meta<typeof TownBuildingCost>

export default META

type Story = StoryObj<typeof META>

export const Default: Story = {}
