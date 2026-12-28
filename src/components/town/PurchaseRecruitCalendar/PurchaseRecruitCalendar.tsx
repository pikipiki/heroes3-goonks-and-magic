import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { PurchaseRecruitCalendarProps } from './PurchaseRecruitCalendar.types'

export function PurchaseRecruitCalendar({
  recruitsLabel,
  daysLabel,
}: PurchaseRecruitCalendarProps): ReactNode {
  return (
    <>
      <Box component="span" className="ui-header-recruits">
        {recruitsLabel}
      </Box>
      <span className="ui-header-days">{daysLabel}</span>
    </>
  )
}
