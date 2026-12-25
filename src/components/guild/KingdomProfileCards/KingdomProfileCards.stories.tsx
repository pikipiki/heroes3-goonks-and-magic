import { expect } from 'storybook/test'
import { KingdomProfileCards } from './KingdomProfileCards'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Guilde/Détails du royaume',
  component: KingdomProfileCards,
  args: {
    heroTitle: 'Meilleur héros',
    creatureTitle: 'Créature la plus puissante',
    personalityLabel: 'Personnalité',
    skillsLabel: 'Caractéristiques du meilleur héros',
    profile: {
      hero: 'Orrin',
      heroPortrait: 4,
      creature: 'Ange',
      creatureId: 12,
      personality: 'Guerrier',
      skills: [
        { name: 'Attaque', code: 'ATT', value: '8', icon: 40 },
        { name: 'Défense', code: 'DÉF', value: '?', icon: undefined },
      ],
    },
  },
} satisfies Meta<typeof KingdomProfileCards>

export default meta

type Story = StoryObj<typeof meta>

const readProfile: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('img', { name: 'Orrin' })).toBeInTheDocument()
  await expect(canvas.getByRole('img', { name: 'Ange' })).toBeInTheDocument()
  await expect(canvas.getAllByRole('definition')).toHaveLength(2)
}

export const Connu: Story = { play: readProfile }
