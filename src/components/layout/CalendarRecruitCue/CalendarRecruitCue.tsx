import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CalendarRecruitCueProps } from './CalendarRecruitCue.types'

const CHEVRON = '›'

export function CalendarRecruitCue({
  label,
  daysLabel,
}: CalendarRecruitCueProps): ReactNode {
  return (
    <Box component="span" className="calendar-recruit-cue">
      <Box component="span" data-recruit-label>
        {label}
      </Box>
      <Box component="strong" data-recruit-days>
        {daysLabel}
      </Box>
      <Box component="span" className="calendar-chevron" aria-hidden="true">
        {CHEVRON}
      </Box>
    </Box>
  )
}
