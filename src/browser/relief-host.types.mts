import type { ReliefLeave } from './relief/contracts/graphics.types.mjs'

export type ShownReliefView = 'relief' | 'flat' | 'none'

export interface ReliefView {
  readonly isReady: () => boolean
  readonly wake: () => void
  readonly rest: () => void
  readonly close: () => void
}

export interface ReliefHostPlace {
  readonly host: HTMLElement
  readonly onShown: (isShown: boolean) => void
  readonly onLeave: (reason: ReliefLeave) => void
  readonly isWanted: () => boolean
}

export interface ReliefHostOptions<Request, View extends ReliefView> {
  readonly className: string
  readonly attach: (host: HTMLElement) => void
  readonly open: (
    request: Request,
    place: ReliefHostPlace,
  ) => Promise<View | undefined>
  readonly onView: (view: ShownReliefView) => void
  readonly onFailure: () => void
}

export interface ReliefHost<Request, View extends ReliefView> {
  readonly prepare: (name: string, request: Request) => boolean
  readonly show: (width: number, height: number) => void
  readonly rest: () => void
  readonly close: () => void
  readonly shownView: () => View | undefined
}
