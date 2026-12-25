import type { RecruitmentHallServices } from '../../../browser/recruitment-hall-session.mjs'
import type { HallOfferView } from '../../../utils/recruitmentHallView.types'

export interface HallOfferContainerProps extends Pick<
  RecruitmentHallServices,
  'actions' | 'pricesOf'
> {
  readonly offer: HallOfferView
  readonly canRecruitAll: boolean
}
