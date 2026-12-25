import { expect } from 'storybook/test'
import { CreaturePrice } from '../CreaturePrice/CreaturePrice'
import { HallFeature } from './HallFeature'
import type { Meta, StoryObj } from '@storybook/react-vite'

const PRICES = [{ name: 'Or', picture: '', amount: '270' }]

const meta = {
  title: 'Recrutement/Créature choisie',
  component: HallFeature,
  args: {
    name: 'Piquier',
    priceHeading: 'Total',
    priceLabel: 'Coût total',
    price: <CreaturePrice prices={PRICES} />,
    stats: [
      { name: 'Attaque', short: 'ATQ', value: '4' },
      { name: 'Dégâts', short: 'DÉG', value: '1–3' },
    ],
  },
} satisfies Meta<typeof HallFeature>

export default meta

type Story = StoryObj<typeof meta>

const readFeature: Story['play'] = async ({
  args: { name, priceLabel },
  canvas,
}) => {
  await expect(canvas.getByRole('heading', { name })).toBeInTheDocument()
  await expect(canvas.getByLabelText(priceLabel)).toHaveTextContent('270')
  await expect(canvas.getAllByRole('definition')).toHaveLength(2)
}

export const PrixEtCaracteristiques: Story = { play: readFeature }
