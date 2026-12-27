import { HostedDeleteCopy } from './HostedDeleteCopy'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Copie de suppression',
  component: HostedDeleteCopy,
  args: {
    title: 'Delete this game?',
    gameName: 'The Lost Mine',
    explanation:
      'The save and access for every player will be removed from the server.',
  },
} satisfies Meta<typeof HostedDeleteCopy>

export default META

type Story = StoryObj<typeof META>

export const Copie: Story = {}
