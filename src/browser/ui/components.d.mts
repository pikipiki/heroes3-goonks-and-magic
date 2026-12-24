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
export interface ScreenHeaderOptions {
  readonly title: string
  readonly titleId?: string
  readonly subtitle?: string
  readonly closeAttributes?: string
  readonly closeLabel?: string
}

export declare function screenHeaderMarkup(options: ScreenHeaderOptions): string
export declare function actionDockMarkup(content: string): string
export declare function dismissMithrilAction(
  root: Element,
  button: HTMLButtonElement,
): void

export interface MaterialSelects {
  readonly update: () => void
  readonly close: () => void
}

export declare function createMaterialSelects(root: Element): MaterialSelects

export { createPopupMenu } from './menu.mjs'
