import { ExchangeRouteLine } from './ExchangeRouteLine'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Ligne de route',
  component: ExchangeRouteLine,
  args: {
    sourceName: 'Alice',
    destinationName: 'Bob',
    direction: 'swap',
    placeLabel: 'Marché',
  },
} satisfies Meta<typeof ExchangeRouteLine>

export default META

type Story = StoryObj<typeof META>

export const SwapRoute: Story = {}

export const TransferRoute: Story = {
  args: { direction: 'transfer', placeLabel: undefined },
}
