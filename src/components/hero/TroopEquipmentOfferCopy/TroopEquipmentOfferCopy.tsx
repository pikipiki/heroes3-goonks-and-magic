import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TroopEquipmentOfferCopyProps } from './TroopEquipmentOfferCopy.types'

export function TroopEquipmentOfferCopy({
  label,
  description,
}: TroopEquipmentOfferCopyProps): ReactNode {
  return (
    <>
      <Box component="strong">{label}</Box>
      <Box component="span">{description}</Box>
    </>
  )
}
