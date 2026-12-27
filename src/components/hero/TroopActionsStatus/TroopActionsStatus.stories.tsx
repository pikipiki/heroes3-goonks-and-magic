import { TroopActionsStatus } from './TroopActionsStatus'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Statut des actions de troupe',
  component: TroopActionsStatus,
} satisfies Meta<typeof TroopActionsStatus>

export default META

type Story = StoryObj<typeof META>

export const Message: Story = {
  args: { message: 'Waiting for the game…' },
}

export const Empty: Story = {}
