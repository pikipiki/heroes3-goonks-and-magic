import type { AssetLocation } from '../resources.mjs'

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

export interface HeaderOptions {
  readonly title: unknown
  readonly titleId?: string
  readonly subtitle?: string
  readonly closeAttributes?: string
  readonly closeLabel?: string
}

export interface ResourceCostOptions {
  readonly values: readonly number[]
  readonly resourceTypes?: unknown
  readonly assets?: readonly AssetLocation[]
}

export declare const escapeUI: (value: unknown) => string
export declare const uiText: <Text>(english: Text, french: Text) => Text
export declare function screenHeaderMarkup(options: HeaderOptions): string
export declare function resourceCostMarkup(options: ResourceCostOptions): string
export declare function useScreenControls(root: Element): void
export declare const actionDockMarkup: (content: string) => string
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
export interface ScreenComponents {
  readonly dispose: () => void
}
export declare function refreshScreenComponents(root?: Element): void
export declare function installScreenComponents(
  root?: Element,
): ScreenComponents
export declare function dismissMithrilAction(
  root: Element,
  button: HTMLButtonElement,
): void
export { createPopupMenu } from './menu.mjs'
