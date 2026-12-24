export interface ButtonOptions {
  readonly label: string
  readonly attributes?: string
  readonly variant?: string
  readonly icon?: string
  readonly iconSrc?: string
  readonly disabled?: boolean
}

export interface StatEntry {
  readonly name: string
  readonly value: string | number
  readonly icon?: string
}

export interface ScreenHeaderOptions {
  readonly title: string | undefined
  readonly titleId?: string
  readonly subtitle?: string
  readonly closeAttributes?: string
  readonly closeLabel?: string
}

export interface ResourceCost {
  readonly values: readonly number[]
  readonly resourceTypes?: unknown
}

export declare const escapeUI: (value: unknown) => string
export declare const uiText: (english: string, french: string) => string
export declare const actionDockMarkup: (content: string) => string
export declare function screenHeaderMarkup(options: ScreenHeaderOptions): string
export declare function resourceCostMarkup(cost: ResourceCost): string
export declare function buttonMarkup(options: ButtonOptions): string
export declare function statGridMarkup(
  stats: readonly StatEntry[],
  options?: { readonly label?: string },
): string
export declare function decorateButton<Control extends HTMLElement>(
  button: Control,
  options?: { readonly icon?: boolean; readonly variant?: string },
): Control
export declare function useScreenComponents(root: Element): void
export declare function useActionDock(
  dock: Element,
  options?: { readonly overflow?: boolean; readonly limit?: number },
): void
