import { Paper } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { RecruitStockSummaryProps } from './RecruitStockSummary.types'

export function RecruitStockSummary({
  stockLabel,
  availableCount,
}: RecruitStockSummaryProps): ReactNode {
  return (
    <Paper component="article" variant="outlined" className="recruit-stock">
      <span>{stockLabel}</span>
      <strong>{availableCount}</strong>
    </Paper>
  )
}
