import { CreatureStats } from './CreatureStats'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  component: CreatureStats,
} satisfies Meta<typeof CreatureStats>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    rows: [
      { key: 'force', name: 'Force', short: 'For', value: '12' },
      { key: 'agilite', name: 'Agilité', short: null, value: '9' },
    ],
  },
}
