export interface MeasuredSize {
  readonly width: number
  readonly height: number
}

export interface ViewportEvents {
  readonly addEventListener?: (type: string, listener: () => void) => void
  readonly visualViewport?: Pick<EventTarget, 'addEventListener'> | null
}

export type RootSizeTarget = Pick<Element, 'clientWidth' | 'clientHeight'>

export interface RootSizeObserver {
  new (notification: () => void): { observe(target: RootSizeTarget): void }
}
