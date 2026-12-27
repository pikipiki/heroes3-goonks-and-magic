import { TemporaryBootStage } from './TemporaryBootStage'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Chargement/Étape de démarrage temporaire',
  component: TemporaryBootStage,
  args: {
    stepLabel: 'Étape 1 sur 2',
    title: 'Chargement du moteur en mode temporaire…',
    detail: 'Téléchargement en cours.',
    note: 'Ce premier chargement peut prendre un moment.',
  },
} satisfies Meta<typeof TemporaryBootStage>

export default META

type Story = StoryObj<typeof META>

export const Indéterminée: Story = {}
