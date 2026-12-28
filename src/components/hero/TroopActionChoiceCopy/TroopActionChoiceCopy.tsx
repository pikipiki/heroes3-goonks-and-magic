import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TroopActionChoiceCopyProps } from './TroopActionChoiceCopy.types'

export function TroopActionChoiceCopy({
  title,
  description,
}: TroopActionChoiceCopyProps): ReactNode {
  return (
    <>
      <Box component="strong">{title}</Box>
      <Box component="span">{description}</Box>
    </>
  )
}
