import type { RecruitmentHallServices } from '../../../browser/recruitment-hall-session.types.mjs'
import type { HallOfferView } from '../../../utils/recruitmentHallView.types'

export interface HallOfferContainerProps extends Pick<
  RecruitmentHallServices,
  'actions' | 'pricesOf'
> {
  readonly offer: HallOfferView
  readonly canRecruitAll: boolean
}
