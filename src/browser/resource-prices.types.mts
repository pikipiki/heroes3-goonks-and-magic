import type { AssetLocation } from './resources.mjs'

export interface ResourcePrice {
  readonly name: string
  readonly picture: string
  readonly amount: string
}

export interface PricedResources {
  readonly values: unknown
  readonly resourceTypes?: unknown
  readonly assets?: readonly AssetLocation[]
}

export interface CreaturePurchase extends PricedResources {
  readonly quantity: number
}
