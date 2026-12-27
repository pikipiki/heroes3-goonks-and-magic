import { OnlineLobbyNotice } from './OnlineLobbyNotice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Online/Lobby Notice',
  component: OnlineLobbyNotice,
  args: {
    kind: 'players',
    message: 'Aucun joueur disponible pour le moment.',
  },
} satisfies Meta<typeof OnlineLobbyNotice>

export default META

type Story = StoryObj<typeof META>

export const Players: Story = {}

export const Scenarios: Story = {
  args: {
    kind: 'scenarios',
    message: 'Chargement des scénarios en ligne…',
  },
}
