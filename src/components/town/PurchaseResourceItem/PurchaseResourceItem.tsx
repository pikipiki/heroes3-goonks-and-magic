import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { PurchaseResourceItemProps } from './PurchaseResourceItem.types'

const ICON_SIZE = 12

export function PurchaseResourceItem({
  resourceKey,
  resourceLabel,
  quantityLabel,
  iconSource,
}: PurchaseResourceItemProps): ReactNode {
  return (
    <Box
      component="span"
      className="mobile-resource"
      role="listitem"
      data-resource={resourceKey}
      aria-label={resourceLabel}
    >
      {iconSource !== undefined && (
        <img src={iconSource} alt="" width={ICON_SIZE} height={ICON_SIZE} />
      )}
      <span className="resource-quantity">{quantityLabel}</span>
    </Box>
  )
}
