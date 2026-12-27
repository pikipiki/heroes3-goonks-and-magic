import type { ResourcePrice } from '../../../browser/resource-prices.types.mjs'
import type {
  CreaturePortraitCanvas,
  CreaturePortraitProps,
} from '../CreaturePortrait/CreaturePortrait.types'

export interface CreatureUpgradeOption {
  readonly identifier: number
  readonly unitLabel: string
  readonly accessibleLabel: string
  readonly caption: string
  readonly unavailable: boolean
  readonly portrait: CreaturePortraitCanvas
  readonly prices: readonly ResourcePrice[]
}

export interface CreatureUpgradesProps {
  readonly heading: string
  readonly totalCost: string
  readonly options: readonly CreatureUpgradeOption[]
  readonly paintCanvas: CreaturePortraitProps['paintCanvas']
}
