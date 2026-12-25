import { expect } from 'storybook/test'
import { HillFortQuote } from './HillFortQuote'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Ville/Devis du fort de la colline',
  component: HillFortQuote,
  args: { heading: 'Troupes sélectionnées · 2', total: '360', status: '' },
} satisfies Meta<typeof HillFortQuote>

export default meta

type Story = StoryObj<typeof meta>

const readTotal: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('360')).toBeVisible()
}

export const Choisi: Story = { play: readTotal }

export const TropCher: Story = { args: { status: 'Ressources insuffisantes' } }
