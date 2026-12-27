import { RecruitNarrative } from './RecruitNarrative'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  component: RecruitNarrative,
} satisfies Meta<typeof RecruitNarrative>

export default meta

type Story = StoryObj<typeof meta>

export const Populated: Story = {
  args: {
    movementLabel: 'Walk 6',
    rangedLabel: 'Ranged 2',
    description: 'A steady recruit.',
    abilityHeading: 'Abilities',
    emptyAbilityLabel: 'No abilities',
    abilities: [
      {
        label: 'Claw',
        fragments: [
          { text: 'Sharp ', emphasis: false },
          { text: 'claw', emphasis: true },
        ],
      },
    ],
  },
}
