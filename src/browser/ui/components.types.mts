import type { AssetLocation } from '../resources.mjs'

export interface StatEntry {
  readonly name: string
  readonly value: string | number
  readonly icon?: string
}

export interface ResourceCostOptions {
  readonly values: readonly number[]
  readonly resourceTypes?: unknown
  readonly assets?: readonly AssetLocation[]
}

export interface ScreenComponents {
  readonly dispose: () => void
}
