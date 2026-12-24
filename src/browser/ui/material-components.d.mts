export * from './components.mjs'

export interface MaterialField {
  readonly element: HTMLElement
  readonly input: HTMLInputElement
}

export interface FieldOptions {
  readonly type?: string
  readonly name?: string
  readonly value?: string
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
>(tag: Tag): HTMLElementTagNameMap[Tag]
export declare function createUIField(options?: FieldOptions): MaterialField
export declare function createPanelMount(
  panel: Element | null,
  container: Element,
): PanelMount
