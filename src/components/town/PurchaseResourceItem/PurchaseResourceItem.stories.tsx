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

export const AVEC_ICONE: Story = {}

export const SANS_ICONE: Story = {
  args: { iconSource: undefined },
}
