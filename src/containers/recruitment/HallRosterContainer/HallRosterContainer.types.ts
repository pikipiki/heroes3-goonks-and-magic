import type { RecruitmentHallServices } from '../../../browser/recruitment-hall-session.mjs'
import type { HallFamilyView } from '../../../utils/recruitmentHallView.types'

export interface HallRosterContainerProps extends Pick<
  RecruitmentHallServices,
  'actions' | 'attachList' | 'attachPicture' | 'pricesOf'
> {
  readonly families: readonly HallFamilyView[]
}
