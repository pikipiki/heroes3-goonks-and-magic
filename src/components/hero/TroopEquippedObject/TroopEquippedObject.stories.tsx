import { fn } from 'storybook/test'
import { TroopEquippedObject } from './TroopEquippedObject'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Objet équipé de troupe',
  component: TroopEquippedObject,
  args: {
    name: 'Lancier',
    description: 'Une troupe équipée.',
    removeLabel: 'Remettre dans le sac',
    artwork: <span>Art</span>,
    removeDisabled: false,
    onRemove: fn(),
  },
} satisfies Meta<typeof TroopEquippedObject>

export default META

type Story = StoryObj<typeof META>

export const Default: Story = {}
