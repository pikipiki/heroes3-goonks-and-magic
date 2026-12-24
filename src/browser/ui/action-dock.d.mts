export interface ActionDockOptions {
  readonly overflow?: boolean
  readonly limit?: number
  readonly keepButtons?: (
    buttons: readonly HTMLButtonElement[],
  ) => readonly HTMLButtonElement[]
  readonly moreLabel?: string
  readonly surface?: string
}

export declare function useActionDock(
  dock: Element | null | undefined,
  options?: ActionDockOptions,
): void
export declare function closeActionDockMenu(dock: Element): void
export declare function restoreActionDock(dock: Element): void
