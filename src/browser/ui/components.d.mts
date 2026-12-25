import type { AssetLocation } from '../resources.mjs'

export interface StatEntry {
  readonly name: string
  readonly value: string | number
  readonly icon?: string
}

export interface ResourceCostOptions {
  readonly values: readonly number[]
  readonly resourceTypes?: unknown
  readonly assets?: readonly AssetLocation[]
}

export declare function resourceCostMarkup(options: ResourceCostOptions): string
export declare function statGridMarkup(
  stats: readonly StatEntry[],
  options?: { readonly label?: string },
): string
export declare function useScreenComponents(root: Element): void
export interface ScreenComponents {
  readonly dispose: () => void
}

export declare function refreshScreenComponents(root?: Element): void
export declare function installScreenComponents(
  root?: Element,
): ScreenComponents
export { createPopupMenu } from './menu.mjs'
export { useActionDock } from './action-dock.mjs'
export {
  dismissMithrilAction,
  placeMithrilAction,
  useChoiceTile,
  useNavigation,
  useQuantityStepper,
  useScreenControls,
  useTabs,
} from './controls.mjs'
export {
  actionDockMarkup,
  buttonMarkup,
  decorateButton,
  escapeUI,
  iconButtonMarkup,
  noticeMarkup,
  radioChoicesMarkup,
  screenHeaderMarkup,
  uiText,
} from './primitives.mjs'
export type { ButtonOptions, HeaderOptions } from './primitives.mjs'
