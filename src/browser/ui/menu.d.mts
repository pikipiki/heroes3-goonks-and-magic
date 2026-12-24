export interface PopupMenuOptions {
  readonly anchor: HTMLButtonElement
  readonly container?: Element
  readonly role?: string
  readonly className?: string
  readonly label?: string | (() => string)
  readonly bindAnchor?: boolean
  readonly placement?: string
}

export interface PopupMenu {
  readonly list: HTMLElement
  readonly open: boolean
  readonly show: () => void
  readonly close: (restore?: boolean) => void
  readonly setItems: (items: readonly Element[]) => void
  readonly dispose: () => void
}

export declare function createPopupMenu(options: PopupMenuOptions): PopupMenu
