import { RecruitCreaturePrice } from './RecruitCreaturePrice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  component: RecruitCreaturePrice,
  title: 'Creature/RecruitCreaturePrice',
} satisfies Meta<typeof RecruitCreaturePrice>

export default META

type Story = StoryObj<typeof META>

export const Basic: Story = {
  args: {
    label: 'Recruter',
    prices: [{ amount: '100', name: 'Or', picture: '' }],
  },
}
