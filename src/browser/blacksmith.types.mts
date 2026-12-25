import type { BlacksmithState } from './engine/blacksmith-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'

export interface BlacksmithServices {
  readonly state: StateSource<BlacksmithState>
  readonly send: SendOrder
}

export interface BlacksmithOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
}

export interface BlacksmithFrame {
  readonly mode?: string
  readonly dialogKind?: string
  readonly blacksmith?: unknown
}

export interface BlacksmithScreen {
  readonly update: (frame: BlacksmithFrame) => void
  readonly paint: (source: HTMLCanvasElement) => boolean
}
