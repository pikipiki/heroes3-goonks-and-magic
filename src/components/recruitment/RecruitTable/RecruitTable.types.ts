import type { RecruitLineView } from '../../../utils/weeklyRecruitsView.types'

export interface RecruitTableLabels {
  readonly table: string
  readonly creatures: string
  readonly stock: string
  readonly nextWeek: string
  readonly locked: string
  readonly portal: string
}

export interface RecruitTableProps {
  readonly lines: readonly RecruitLineView[]
  readonly labels: RecruitTableLabels
}
