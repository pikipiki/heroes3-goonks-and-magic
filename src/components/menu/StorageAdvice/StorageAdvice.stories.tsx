import { expect } from 'storybook/test'
import { StorageAdvice } from './StorageAdvice'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Menu du jeu/Aide au stockage',
  component: StorageAdvice,
  args: {
    devices: [
      { device: 'Mac · Safari', steps: 'Safari → Réglages → Confidentialité.' },
    ],
    notes: ['Effacer les données du site efface aussi les sauvegardes.'],
    links: [
      { label: 'Aide Apple iPhone', address: 'https://support.apple.com/' },
      { label: 'Aide Chrome', address: 'https://support.google.com/chrome' },
    ],
  },
} satisfies Meta<typeof StorageAdvice>

export default meta

type Story = StoryObj<typeof meta>

const findLinks: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByRole('link')).toHaveLength(2)
}

export const Conseils: Story = { play: findLinks }
