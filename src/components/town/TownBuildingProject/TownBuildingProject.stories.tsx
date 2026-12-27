import { fn } from 'storybook/test'

import { TownBuildingProject } from './TownBuildingProject'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Town/TownBuildingProject',
  component: TownBuildingProject,
} satisfies Meta<typeof TownBuildingProject>

export default meta

type Story = StoryObj<typeof meta>

export const Citadelle: Story = {
  args: {
    label: 'Dépendances de construction',
    goalLabel: 'Objectif',
    goalName: 'Citadelle',
    expanded: true,
    steps: {
      label: 'Étapes de construction',
      activeId: 2,
      steps: [
        { id: 1, label: 'Fort', completed: true },
        { id: 2, label: 'Citadelle', completed: false },
      ],
    },
    onExpanded: fn(),
  },
}
