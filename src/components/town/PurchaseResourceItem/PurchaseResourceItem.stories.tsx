import { PurchaseResourceItem } from './PurchaseResourceItem'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Ressource à acheter',
  component: PurchaseResourceItem,
  args: {
    resourceKey: 'gold',
    resourceLabel: 'Or',
    quantityLabel: '125',
    iconSource: '/img/gold.png',
  },
} satisfies Meta<typeof PurchaseResourceItem>

export default META

type Story = StoryObj<typeof META>

export const AvecIcone: Story = {}

export const SansIcone: Story = {
  args: { iconSource: undefined },
}
