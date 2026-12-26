import { expect } from 'storybook/test'
import { CreaturePrice } from './CreaturePrice'
import type { Meta, StoryObj } from '@storybook/react-vite'

const GOLD = {
  name: 'Or',
  picture: './web/h3-theme/resource-gold.png',
  amount: '1 200',
}
const WOOD = {
  name: 'Bois',
  picture: './web/h3-theme/resource-wood.png',
  amount: '2',
}

const meta = {
  title: 'Recrutement/Prix par ressource',
  component: CreaturePrice,
  args: { prices: [GOLD, WOOD] },
} satisfies Meta<typeof CreaturePrice>

export default meta

type Story = StoryObj<typeof meta>

const readPrices: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('img', { name: GOLD.name })).toBeVisible()
  await expect(canvas.getByRole('img', { name: WOOD.name })).toBeVisible()
  await expect(canvas.getByText(GOLD.amount)).toBeVisible()
  await expect(canvas.getByText(WOOD.amount)).toBeVisible()
}

const readTextPrice: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(WOOD.name)).toBeVisible()
  await expect(canvas.getByText(WOOD.amount)).toBeVisible()
  await expect(canvas.queryByRole('img')).not.toBeInTheDocument()
}

export const PrixIllustre: Story = { play: readPrices }

export const PrixSansIcone: Story = {
  args: { prices: [{ ...WOOD, picture: '' }] },
  play: readTextPrice,
}
