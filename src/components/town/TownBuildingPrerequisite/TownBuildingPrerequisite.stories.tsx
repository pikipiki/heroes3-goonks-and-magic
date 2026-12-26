import { TownBuildingPrerequisite } from './TownBuildingPrerequisite'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Prérequis de bâtiment',
  component: TownBuildingPrerequisite,
  args: {
    instruction: 'Construis d’abord',
    buildingName: 'Château',
  },
} satisfies Meta<typeof TownBuildingPrerequisite>

export default META

type Story = StoryObj<typeof META>

export const Prerequis: Story = {}
