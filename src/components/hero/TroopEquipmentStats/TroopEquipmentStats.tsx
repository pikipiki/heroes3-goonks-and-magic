import { Typography } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { TroopEquipmentStatsProps } from './TroopEquipmentStats.types'

export function TroopEquipmentStats({
  stats,
}: TroopEquipmentStatsProps): ReactNode {
  return (
    <Typography component="p" variant="body2" className="troop-effective">
      {stats}
    </Typography>
  )
}
