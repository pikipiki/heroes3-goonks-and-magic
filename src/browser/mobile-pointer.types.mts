import type { LayoutPoint } from './mobile-layout.mjs'

export interface MobilePointerOptions {
  readonly clock?: () => number
  readonly send?: (point: LayoutPoint, action: number) => void
}

export interface MobilePointer {
  send(point: LayoutPoint, action?: number): void
  hold(point: LayoutPoint): void
  expire(): void
}

export interface HeldPointerPopup {
  readonly point: LayoutPoint
  readonly end: number
}
