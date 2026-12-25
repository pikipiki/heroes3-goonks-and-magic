import { expect } from 'storybook/test'
import { TradeTotal } from './TradeTotal'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Marché/Total de l’échange',
  component: TradeTotal,
  args: {
    label: 'Total de l’échange',
    message: 'Choisis deux ressources différentes.',
    total: {
      give: { name: 'Mithril', picture: '', amount: '2' },
      receive: {
        name: 'Or',
        picture: './web/h3-theme/resource-gold.png',
        amount: '5 000',
      },
    },
  },
} satisfies Meta<typeof TradeTotal>

export default meta

type Story = StoryObj<typeof meta>

const readTotal: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('status', {
      name: 'Total de l’échange: 2 Mithril → 5 000 Or',
    }),
  ).toBeVisible()
}

const readMessage: Story['play'] = async ({ args: { message }, canvas }) => {
  await expect(canvas.getByRole('status')).toHaveTextContent(message)
}

export const Offre: Story = { play: readTotal }

export const SansOffre: Story = { args: { total: null }, play: readMessage }
