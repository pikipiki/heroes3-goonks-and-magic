import type { HallPurchaseView } from '../../../utils/recruitmentHallView.types'

export interface HallActionsProps {
  readonly purchase: HallPurchaseView
  readonly detailsLabel: string
  readonly recruitAllLabel: string
  readonly canRecruitAll: boolean
  readonly onPurchase: () => void
  readonly onUnlock: () => void
  readonly onInspect: () => void
  readonly onRecruitAll: () => void
}
