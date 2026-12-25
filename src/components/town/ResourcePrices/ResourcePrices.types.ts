import type { ResourcePrice } from '../../../browser/resource-prices.types.mjs'

export interface ResourcePricesProps {
  readonly prices: readonly ResourcePrice[]
  readonly freeLabel: string
}
