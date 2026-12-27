import { TroopActionChoiceCopy } from './TroopActionChoiceCopy'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Choix de troupe/Texte',
  component: TroopActionChoiceCopy,
  args: {
    title: 'Laisser sur la carte',
    description: 'Choisis la quantité et une case adjacente.',
  },
} satisfies Meta<typeof TroopActionChoiceCopy>

export default META

type Story = StoryObj<typeof META>

export const Copie: Story = {}
