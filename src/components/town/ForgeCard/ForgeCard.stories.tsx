import { ForgeCard } from './ForgeCard'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Ville/Machine de la forge',
  component: ForgeCard,
  args: {
    machine: 'Baliste',
    notes: ['Équipez le héros en visite d’une machine de guerre.'],
    statsTitle: 'Niveau actuel et niveau suivant',
    stats: [],
    goldLabel: 'Or',
    price: '2 500',
    refusal: '',
  },
} satisfies Meta<typeof ForgeCard>

export default meta

type Story = StoryObj<typeof meta>

export const Achat: Story = {}

export const Amelioration: Story = {
  args: {
    notes: [
      'Niveau actuel 1 · Améliorations disponibles aujourd’hui 3',
      'En stock · 2',
      'Détenues par le héros · 1',
    ],
    stats: [
      { name: 'PV de base', value: '250 → 300' },
      { name: 'Dégâts du tir', value: '110% → 120%' },
    ],
  },
}

export const Refus: Story = { args: { refusal: 'Or insuffisant.' } }
