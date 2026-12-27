export interface RecruitAmountPrice {
  readonly resourceKey: string
  readonly resourceLabel: string
  readonly quantityLabel: string
  readonly iconSource?: string
}

export interface RecruitAmountSummaryProps {
  readonly totalLabel: string
  readonly freeLabel: string
  readonly loadingLabel?: string
  readonly unavailableLabel?: string
  readonly prices: readonly RecruitAmountPrice[]
}
