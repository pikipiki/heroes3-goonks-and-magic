import { CampaignInterlude } from './CampaignInterlude'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Campagne/Attente',
  component: CampaignInterlude,
  args: {
    title: 'Démarrage du scénario…',
    help: 'Le moteur prépare l’aventure.',
  },
} satisfies Meta<typeof CampaignInterlude>

export default meta

type Story = StoryObj<typeof meta>

export const Chargement: Story = {}
