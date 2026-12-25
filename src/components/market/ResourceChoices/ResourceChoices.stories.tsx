import { expect, fn } from 'storybook/test'
import { ResourceChoices } from './ResourceChoices'
import type { Meta, StoryObj } from '@storybook/react-vite'

const WOOD = {
  id: 0,
  name: 'Bois',
  label: 'Bois 20',
  exactLabel: 'Bois · 20',
  picture: './web/h3-theme/resource-wood.png',
  stock: '20',
  chosen: true,
  blocked: false,
}

const GOLD = {
  id: 6,
  name: 'Or',
  label: 'Or 1 250 000',
  exactLabel: 'Or · 1250000',
  picture: './web/h3-theme/resource-gold.png',
  stock: '1 250 000',
  chosen: false,
  blocked: true,
}

const MITHRIL = {
  id: 7,
  name: 'Mithril',
  label: 'Mithril 3',
  exactLabel: 'Mithril · 3',
  picture: '',
  stock: '3',
  chosen: false,
  blocked: false,
}

const meta = {
  title: 'Marché/Choix d’une ressource',
  component: ResourceChoices,
  args: {
    side: 'give',
    title: 'Tu donnes',
    tiles: [WOOD, GOLD, MITHRIL],
    attach: fn(() => fn()),
    onChoose: fn(),
  },
} satisfies Meta<typeof ResourceChoices>

export default meta

type Story = StoryObj<typeof meta>

const chooseResource: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  await expect(canvas.getByRole('button', { name: GOLD.label })).toBeDisabled()
  await userEvent.click(canvas.getByRole('button', { name: MITHRIL.label }))

  await expect(onChoose).toHaveBeenCalledWith(MITHRIL.id)
}

export const Vente: Story = { play: chooseResource }
