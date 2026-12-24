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

export declare const escapeUI: (value: unknown) => string
export declare function buttonMarkup(options: ButtonOptions): string
export declare function statGridMarkup(
  stats: readonly StatEntry[],
  options?: { readonly label?: string },
): string
export declare function decorateButton(
  button: HTMLButtonElement,
  options?: { readonly icon?: boolean; readonly variant?: string },
): HTMLButtonElement
export declare function useScreenComponents(root: Element): void
export declare function useActionDock(
  dock: Element,
  options?: { readonly overflow?: boolean; readonly limit?: number },
): void
export interface ScreenComponents {
  readonly dispose: () => void
}
export declare function refreshScreenComponents(root?: Element): void
export declare function installScreenComponents(
  root?: Element,
): ScreenComponents
