export declare function disposeMaterialRoot(
  host: Element,
  restoreDom?: boolean,
): void
export declare function createMaterialElement<
  Tag extends keyof HTMLElementTagNameMap,
>(tag: Tag): HTMLElementTagNameMap[Tag]
export declare function detachMaterialPanel(
  panel: Element,
  owner: Element,
): void

export interface MaterialSelectOptions {
  readonly select: HTMLSelectElement
  readonly label: string
  readonly value: string
  readonly disabled: boolean
  readonly direction: 'auto' | 'down' | 'up'
  readonly options: readonly {
    readonly value: string
    readonly label: string
    readonly icon: string
    readonly literal: boolean
    readonly disabled: boolean
  }[]
  readonly onChange: (value: string) => void
}

export declare function renderMaterialSelect(
  host: Element,
  options: MaterialSelectOptions,
): void
