import { CreatureExperience } from './CreatureExperience'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  component: CreatureExperience,
  title: 'Creature/CreatureExperience',
} satisfies Meta<typeof CreatureExperience>

export default META

type Story = StoryObj<typeof META>

export const Training: Story = {
  args: {
    stats: [{ key: 'attack', name: 'Attack', short: 'Atk', value: '4' }],
    sectionLabel: 'Troop experience',
    rankLabel: 'Rank 2 / 10',
    rank: 2,
    maximumRank: 10,
    experienceText: '250 / 400 XP',
    progress: { label: 'XP to rank 3', percent: 40 },
    bonusesLabel: 'Current rank bonuses',
    bonuses: [
      { label: 'defense', fragments: [{ text: '+1 Defense', emphasis: true }] },
    ],
    hasPreview: false,
  },
}
