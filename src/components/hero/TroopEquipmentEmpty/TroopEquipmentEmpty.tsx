import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TroopEquipmentEmptyProps } from './TroopEquipmentEmpty.types'

export function TroopEquipmentEmpty({
  instruction,
}: TroopEquipmentEmptyProps): ReactNode {
  return (
    <Typography component="p" variant="body2">
      {instruction}
    </Typography>
  )
}
