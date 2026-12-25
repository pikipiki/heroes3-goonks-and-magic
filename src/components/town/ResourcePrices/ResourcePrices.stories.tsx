import { expect } from 'storybook/test'
import { ResourcePrices } from './ResourcePrices'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Ville/Prix en ressources',
  component: ResourcePrices,
  args: {
    prices: [
      { name: 'Bois', picture: '', amount: '3' },
      { name: 'Or', picture: '', amount: '12 500' },
    ],
    freeLabel: 'Gratuit',
  },
} satisfies Meta<typeof ResourcePrices>

export default meta

type Story = StoryObj<typeof meta>

const readPrice: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('12 500')).toBeVisible()
}

export const Payant: Story = { play: readPrice }

export const Offert: Story = { args: { prices: [] } }
