import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { HostedCastleCardCopyProps } from './HostedCastleCardCopy.types'

export function HostedCastleCardCopy({
  caption,
  factionName,
  actionLabel,
}: HostedCastleCardCopyProps): ReactNode {
  return (
    <Box component="span">
      <Box component="small">{caption}</Box>
      <Box component="strong">{factionName}</Box>
      <Box component="em">{actionLabel}</Box>
    </Box>
  )
}
