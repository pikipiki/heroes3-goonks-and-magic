import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingGroupHeadingProps } from './TownBuildingGroupHeading.types'

export function TownBuildingGroupHeading({
  label,
  amount,
}: TownBuildingGroupHeadingProps): ReactNode {
  return (
    <Typography component="h3" variant="h3">
      {label} <span className="building-count">{amount}</span>
    </Typography>
  )
}
