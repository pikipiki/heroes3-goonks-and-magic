import type { RadarModel } from './radar-runtime.mjs'

export * from './components.mjs'

export interface MaterialField {
  readonly element: HTMLElement
  readonly input: HTMLInputElement
}

export interface FieldOptions {
  readonly type?: string
  readonly name?: string
  readonly value?: string | number
  readonly min?: number
  readonly disabled?: boolean
  readonly defaultChecked?: boolean
}

export interface PanelMount {
  readonly mounted: boolean
  readonly show: () => void
  readonly hide: () => void
  readonly toggle: (visible: boolean) => void
}

export declare function renderMarkup(target: Element, markup: string): void
export declare function createUIElement<
  Tag extends keyof HTMLElementTagNameMap,
>(
  tag: Tag,
  options?: { readonly className?: string },
): HTMLElementTagNameMap[Tag]
export interface CreatureStatsUnit {
  readonly attack?: number | null
  readonly defense?: number | null
  readonly damageMin?: number | null
  readonly damageMax?: number | null
  readonly health?: number | null
  readonly speed?: number | null
}

export interface ConfirmationOptions {
  readonly container: Element
  readonly title: string
  readonly message: string
  readonly confirmLabel?: string
  readonly cancelLabel?: string
}

export declare function restoreMovedActions(root: Element): void
export declare function chipMarkup(options: {
  readonly label: string
  readonly tone?: string
}): string
export declare function creatureStatsMarkup(
  unit: CreatureStatsUnit,
  options?: { readonly compact?: boolean },
): string
export declare function useRadarChart(
  host: HTMLElement,
  model: RadarModel,
): () => void
export declare function requestMaterialConfirmation(
  options: ConfirmationOptions,
): Promise<boolean>
export declare function createUIField(options?: FieldOptions): MaterialField
export declare function createPanelMount(
  panel: Element | null,
  container: Element,
): PanelMount
