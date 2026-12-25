import { expect } from 'storybook/test'
import { StorageSizes } from './StorageSizes'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Menu du jeu/Espace occupé',
  component: StorageSizes,
  args: {
    sizes: [
      { name: 'Fichiers du jeu', size: '12,3 Mo' },
      { name: 'Sauvegardes', size: '12,7 Ko · 2 fichiers' },
    ],
  },
} satisfies Meta<typeof StorageSizes>

export default meta

type Story = StoryObj<typeof meta>

const readSizes: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByRole('definition')).toHaveLength(2)
}

export const Mesure: Story = { play: readSizes }
