import type { ResourcePrice } from '../../../browser/resource-prices.mjs'

export interface ResourcePricesProps {
  readonly prices: readonly ResourcePrice[]
  readonly freeLabel: string
}
