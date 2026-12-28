import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingCostProps } from './TownBuildingCost.types'

export function TownBuildingCost({ rows }: TownBuildingCostProps): ReactNode {
  if (rows.length === 0) {
    return null
  }

  const costRows = rows.map((costRow) => {
    const { resourceKey, amount, label, iconUrl } = costRow
    const accessibleLabel = `${amount} ${label}`
    const hasIcon = iconUrl !== undefined && iconUrl !== ''

    if (!hasIcon) {
      return (
        <Box component="span" key={resourceKey}>
          {accessibleLabel}
        </Box>
      )
    }

    return (
      <Box
        key={resourceKey}
        component="span"
        role="img"
        aria-label={accessibleLabel}
        title={label}
      >
        <img src={iconUrl} alt="" />
        {amount}
      </Box>
    )
  })

  return (
    <Box component="span" className="building-cost">
      {costRows}
    </Box>
  )
}
