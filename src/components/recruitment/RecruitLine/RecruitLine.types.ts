import type { RecruitLineView } from '../../../utils/weeklyRecruitsView.types'

export interface RecruitLineProps {
  readonly line: RecruitLineView
  readonly lockedLabel: string
  readonly portalLabel: string
}
