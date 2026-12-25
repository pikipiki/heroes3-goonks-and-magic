import { StatGrid } from './StatGrid'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Mise en page/Caractéristiques',
  component: StatGrid,
  args: {
    label: 'Statistiques de la machine',
    stats: [
      { name: 'PV de base', value: '250' },
      { name: 'Soins par action', value: '60' },
    ],
  },
} satisfies Meta<typeof StatGrid>

export default meta

type Story = StoryObj<typeof meta>

export const Deux: Story = {}

export const Aucune: Story = { args: { stats: [] } }
