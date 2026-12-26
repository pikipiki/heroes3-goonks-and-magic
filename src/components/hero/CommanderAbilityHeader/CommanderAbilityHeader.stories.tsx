import { CommanderAbilityHeader } from './CommanderAbilityHeader'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/En-tête de capacité',
  component: CommanderAbilityHeader,
  args: {
    icon: 'ATK+DEF',
    title: 'Fireball',
    status: 'Learned',
  },
} satisfies Meta<typeof CommanderAbilityHeader>

export default META

type Story = StoryObj<typeof META>

export const Learned: Story = {
  args: {
    status: 'Learned',
  },
}
