import { CommanderTreeIntroduction } from './CommanderTreeIntroduction'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Introduction de l’arbre du commandant',
  component: CommanderTreeIntroduction,
  args: {
    introduction: 'Deux compétences Maître débloquent leur capacité commune.',
  },
} satisfies Meta<typeof CommanderTreeIntroduction>

export default META

type Story = StoryObj<typeof META>

export const Introduction: Story = {
  args: {
    introduction: 'Deux compétences Maître débloquent leur capacité commune.',
  },
}
