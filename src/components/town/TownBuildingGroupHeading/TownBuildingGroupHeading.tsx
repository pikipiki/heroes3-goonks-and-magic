import { Typography } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingGroupHeadingProps } from './TownBuildingGroupHeading.types'

export function TownBuildingGroupHeading({
  label,
  amount,
}: TownBuildingGroupHeadingProps): ReactNode {
  return (
    <Typography component="h3" variant="h3">
      {label}{' '}
      <Typography component="span" className="building-count">
        {amount}
      </Typography>
    </Typography>
  )
}
