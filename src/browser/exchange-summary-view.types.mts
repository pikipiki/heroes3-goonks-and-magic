import type { ExchangeRouteLineProps } from '../components/hero/ExchangeRouteLine/ExchangeRouteLine.types.js'

export interface ExchangeSummaryView {
  readonly titleLabel: string | undefined
  readonly descriptionLabel: string | undefined
  readonly route: ExchangeRouteLineProps | undefined
  readonly statusLabel: string
}
