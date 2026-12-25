import type { RecruitmentHallServices } from '../../../browser/recruitment-hall-session.types.mjs'
import type { HallFamilyView } from '../../../utils/recruitmentHallView.types'

export interface HallRosterContainerProps extends Pick<
  RecruitmentHallServices,
  'actions' | 'attachList' | 'attachPicture' | 'pricesOf'
> {
  readonly families: readonly HallFamilyView[]
}
