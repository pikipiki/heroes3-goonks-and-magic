export { renderMaterialNodes } from './mui-runtime.mjs'

import type { RadarModel } from './radar-runtime.mjs'

export * from './components.mjs'
export { useBattleControls } from './battle-controls.mjs'
export { setClickHandler } from './controls.mjs'
export { useKingdomChrome } from './kingdom-chrome.mjs'
export { commanderChoiceMarkup } from './commander-skill.mjs'
export { creatureStatsMarkup } from './data-display.mjs'
export type { CreatureStatsUnit } from './data-display.mjs'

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

export interface AccordionOptions {
  readonly parent: Element
  readonly className?: string
  readonly markup?: string
  readonly open?: boolean
  readonly existingHost?: HTMLElement | null | undefined
}

export interface RatingOptions {
  readonly value: number
  readonly max?: number
  readonly label?: string
}

export declare function createAccordion(
  options: AccordionOptions,
): HTMLDetailsElement
export declare const commanderSkillArt: (skillId: number) => string

export declare function ratingMarkup(options: RatingOptions): string
export interface MaterialSelects {
  readonly update: () => void
  readonly close: () => void
}

export interface Chip {
  readonly label: string
  readonly tone?: string
}

export interface StatComparisonRow {
  readonly name: string
  readonly short: string
  readonly value: string | number
  readonly gain?: Chip | null
  readonly progress?: {
    readonly value: number
    readonly buffer: number
    readonly label: string
  }
}

export declare function renderMarkup(
  target: Element,
  markup: string,
  options?: { readonly stable?: boolean },
): void
export declare function renderExistingChildren(
  root: Element,
  options?: { readonly stable?: boolean },
): void
export declare function clearRenderedNodes(
  target: Element,
  options?: { readonly stable?: boolean },
): void
export declare function restoreMovedActions(root: Element): void
export declare function detachUIPanel(panel: ChildNode, owner: Node): void
export declare function createMaterialSelects(root: Element): MaterialSelects
export declare function chipMarkup(chip: Chip): string
export declare function statComparisonMarkup(options: {
  readonly rows: readonly StatComparisonRow[]
  readonly label?: string
}): string
export declare function useRadarChart(
  host: Element,
  model: RadarModel,
): () => void
export declare function createUIElement<
  Tag extends keyof HTMLElementTagNameMap,
>(
  tag: Tag,
  options?: { readonly className?: string },
): HTMLElementTagNameMap[Tag]
export interface ConfirmationOptions {
  readonly container: Element
  readonly title: string
  readonly message: string
  readonly confirmLabel?: string
  readonly cancelLabel?: string
}

export declare function useCreatureOverview(
  panel: HTMLElement,
  options: { readonly mode?: string | undefined },
): void
export declare function requestMaterialConfirmation(
  options: ConfirmationOptions,
): Promise<boolean>
export declare function createUIField(options?: FieldOptions): MaterialField
export declare function createPanelMount(
  panel: Element | null,
  container: Element,
): PanelMount
