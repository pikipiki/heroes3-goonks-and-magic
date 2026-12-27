import { CreatureRankDetails } from './CreatureRankDetails'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  component: CreatureRankDetails,
  args: {
    label: 'Rank attributes',
    rows: [
      {
        name: 'Armor',
        short: 'ARM',
        value: 8,
        gain: { label: '▲ 1', tone: 'success' },
        progress: { label: 'Armor · 7 → 8', value: 70, buffer: 80 },
      },
    ],
    bonuses: {
      label: 'Changed abilities',
      changes: [{ label: '▲ Fearless', tone: 'success' }],
    },
  },
} satisfies Meta<typeof CreatureRankDetails>

export default meta

export const Default: StoryObj<typeof meta> = {}
