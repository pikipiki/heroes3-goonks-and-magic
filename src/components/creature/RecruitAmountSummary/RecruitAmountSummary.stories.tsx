import { RecruitAmountSummary } from './RecruitAmountSummary'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Creature/RecruitAmountSummary',
  component: RecruitAmountSummary,
} satisfies Meta<typeof RecruitAmountSummary>

export default meta

type Story = StoryObj<typeof meta>

export const Standard: Story = {
  args: {
    totalLabel: 'Total',
    freeLabel: 'Free',
    unavailableLabel: 'Unavailable',
    prices: [
      {
        resourceKey: 'gold',
        resourceLabel: 'Gold',
        quantityLabel: '10',
        iconSource: './web/h3-theme/resource-gold.png',
      },
      {
        resourceKey: 'wood',
        resourceLabel: 'Wood',
        quantityLabel: '5',
      },
    ],
  },
}
