import type { PopupMenu } from './menu.mjs'

export interface ActionDockOptions {
  readonly overflow?: boolean
  readonly limit?: number
  readonly keepButtons?: (
    buttons: readonly HTMLButtonElement[],
  ) => readonly HTMLButtonElement[]
  readonly moreLabel?: string
  readonly surface?: string
}

export interface DockOverflow {
  readonly trigger: HTMLButtonElement
  readonly menu: PopupMenu
}

export interface DockRecord {
  buttons: HTMLButtonElement[]
  overflow: DockOverflow | null
}
