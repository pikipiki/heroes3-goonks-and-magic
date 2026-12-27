import { CreatureRankBonuses } from './CreatureRankBonuses'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { CreatureRankBonusesProps } from './CreatureRankBonuses.types'

const meta = {
  component: CreatureRankBonuses,
  args: {
    label: 'Changed abilities',
    changes: [
      { label: 'Gained armor', tone: 'success' },
      { label: 'Lost armor', tone: 'error' },
    ],
  },
} satisfies Meta<CreatureRankBonusesProps>

export default meta

export const Default: StoryObj<typeof meta> = {}
