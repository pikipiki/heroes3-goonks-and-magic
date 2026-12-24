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
