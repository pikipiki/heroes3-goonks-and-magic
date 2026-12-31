export interface AnchorPair {
  container: HTMLDivElement
  anchor: HTMLButtonElement
  anchorTwo: HTMLButtonElement
}

export type ShieldClick = Pick<
  MouseEvent,
  'isTrusted' | 'preventDefault' | 'stopImmediatePropagation'
>
export type ShieldListener = (event: ShieldClick) => void

export interface MenuDocument extends Pick<
  Document,
  'body' | 'activeElement' | 'createElement'
> {
  addEventListener(
    type: string,
    listener: ShieldListener,
    options?: boolean | AddEventListenerOptions,
  ): void
}

export interface MenuSession {
  installed: boolean
  active: unknown
}
