import type { ResourcePrice } from '../../../browser/resource-prices.types.mjs'

export type RecruitCreaturePriceProps = {
  label: string
  prices: readonly ResourcePrice[]
}
