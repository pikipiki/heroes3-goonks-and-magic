import { TroopDismissConfirmation } from './TroopDismissConfirmation'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Confirmation de renvoi',
  component: TroopDismissConfirmation,
  args: {
    title: 'Dismiss this troop?',
    body: 'All creatures in this stack will leave your army permanently. They will not remain on the map.',
  },
} satisfies Meta<typeof TroopDismissConfirmation>

export default META

type Story = StoryObj<typeof META>

export const Confirmation: Story = {}
