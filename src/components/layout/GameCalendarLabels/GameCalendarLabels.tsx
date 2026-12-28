import { Box } from '../../../components/material/components.mjs'
import { CalendarRecruitCue } from '../CalendarRecruitCue/CalendarRecruitCue'

import type { ReactNode } from 'react'
import type { GameCalendarLabelsProps } from './GameCalendarLabels.types'

export function GameCalendarLabels({
  compactDate,
  label,
  daysLabel,
}: GameCalendarLabelsProps): ReactNode {
  return (
    <>
      <Box component="span">{compactDate}</Box>
      <CalendarRecruitCue label={label} daysLabel={daysLabel} />
    </>
  )
}
