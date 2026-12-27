import { Box } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderSummarySpeedProps } from './CommanderSummarySpeed.types'

export function CommanderSummarySpeed({
  speedText,
  speedLabel,
}: CommanderSummarySpeedProps): ReactNode {
  return (
    <Box component="small" className="commander-speed" aria-label={speedLabel}>
      {speedText}
    </Box>
  )
}
