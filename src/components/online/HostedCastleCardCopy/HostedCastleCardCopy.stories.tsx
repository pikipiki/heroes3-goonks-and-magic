import { HostedCastleCardCopy } from './HostedCastleCardCopy'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Copie de carte de château hébergé',
  component: HostedCastleCardCopy,
  args: {
    caption: 'Faction de départ',
    factionName: 'Rouge',
    actionLabel: 'Choisir le château ›',
  },
} satisfies Meta<typeof HostedCastleCardCopy>

export default META

type Story = StoryObj<typeof META>

export const CarteComplete: Story = {}
