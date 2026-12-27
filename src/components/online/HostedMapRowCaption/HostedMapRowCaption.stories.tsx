import { HostedMapRowCaption } from './HostedMapRowCaption'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Légende de carte hébergée',
  component: HostedMapRowCaption,
  args: {
    mapName: 'Adventure map',
    metadataLabel: '2 players',
    selected: false,
  },
} satisfies Meta<typeof HostedMapRowCaption>

export default META

type Story = StoryObj<typeof META>

export const Unselected: Story = {}

export const Selected: Story = {
  args: { selected: true },
}
