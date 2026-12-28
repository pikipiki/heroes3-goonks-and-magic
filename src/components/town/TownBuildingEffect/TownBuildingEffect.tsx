import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingEffectProps } from './TownBuildingEffect.types'

export function TownBuildingEffect({
  description,
}: TownBuildingEffectProps): ReactNode {
  return (
    <Typography variant="body2" component="p">
      {description}
    </Typography>
  )
}
