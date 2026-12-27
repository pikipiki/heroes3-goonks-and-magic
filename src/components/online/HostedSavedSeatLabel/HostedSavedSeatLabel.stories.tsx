import { HostedSavedSeatLabel } from './HostedSavedSeatLabel'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Libellé de place mémorisée',
  component: HostedSavedSeatLabel,
  args: {
    gameName: 'Partie dédiée',
    referenceLabel: '#abc123',
    presenceLabel: '2 joueurs connectés',
  },
} satisfies Meta<typeof HostedSavedSeatLabel>

export default META

type Story = StoryObj<typeof META>

export const Libelle: Story = {}
