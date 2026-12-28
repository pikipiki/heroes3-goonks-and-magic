import { Box } from '../../../components/material/components.mjs'
import { PurchaseResourceItem } from './PurchaseResourceItem'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { PurchaseResourceItemProps } from './PurchaseResourceItem.types'

function renderResourceItem({
  resourceKey,
  resourceLabel,
  quantityLabel,
  iconSource,
}: PurchaseResourceItemProps): ReactElement {
  return (
    <Box role="list">
      <PurchaseResourceItem
        resourceKey={resourceKey}
        resourceLabel={resourceLabel}
        quantityLabel={quantityLabel}
        iconSource={iconSource}
      />
    </Box>
  )
}

const META = {
  title: 'Ville/Ressource à acheter',
  component: PurchaseResourceItem,
  render: renderResourceItem,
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
