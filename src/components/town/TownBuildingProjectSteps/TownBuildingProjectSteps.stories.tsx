import { TownBuildingProjectSteps } from './TownBuildingProjectSteps'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Town/TownBuildingProjectSteps',
  component: TownBuildingProjectSteps,
} satisfies Meta<typeof TownBuildingProjectSteps>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    label: 'Étapes du projet',
    activeId: 2,
    steps: [
      { id: 1, label: 'Fondations', completed: true },
      { id: 2, label: 'Charpente', completed: false },
    ],
  },
}
