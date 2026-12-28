import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { HostedCastleChoiceCopyProps } from './HostedCastleChoiceCopy.types'

export function HostedCastleChoiceCopy({
  name,
  selectedMark,
}: HostedCastleChoiceCopyProps): ReactNode {
  const mark = selectedMark ?? ''

  return (
    <>
      <Box component="span" className="lobby-choice-name">
        {name}
      </Box>
      <Box component="span" className="lobby-choice-check" aria-hidden="true">
        {mark}
      </Box>
    </>
  )
}
