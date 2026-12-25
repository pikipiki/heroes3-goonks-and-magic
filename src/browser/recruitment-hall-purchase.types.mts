import type { SendOrder } from './engine/order-codes.mjs'
import type { HallPreview } from './recruitment-hall-preview.mjs'
import type { HallStateStore } from './recruitment-hall-state.types.mjs'

export interface HallPurchaseOptions {
  readonly state: HallStateStore
  readonly preview: HallPreview
  readonly send: SendOrder
}

export interface HallPurchase {
  readonly purchase: () => void
  readonly settle: () => void
  readonly forget: () => void
}

export interface ExpectedPurchase {
  readonly unitId: number
  readonly count: number | undefined
  readonly armies: string
}
