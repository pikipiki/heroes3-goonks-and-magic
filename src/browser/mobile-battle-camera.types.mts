import type { SendOrder } from './engine/order-codes.mjs'
import type { VerticalGeometry } from './battle-vertical.mjs'

export type NativeBattleView = 'whole' | 'close'

export interface MobileBattleCameraOptions {
  readonly root: HTMLElement
  readonly rootSize: { readonly width: number; readonly height: number }
  readonly scene: HTMLCanvasElement
  readonly getMode: () => string
  readonly sendOrder: SendOrder
}

export interface MobileBattleCamera {
  readonly view: NativeBattleView
  readonly geometry: VerticalGeometry | null
  verticalActive(): boolean
  orientedView(): NativeBattleView
  syncVertical(): void
  setGeometry(next: VerticalGeometry): void
  prepareBattle(): void
  resetView(): void
  toggleView(): void
}
