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

export interface MaterialMenuOptions {
  readonly anchor: HTMLButtonElement
  readonly container: Element | null
  readonly role: string
  readonly label: string | null | (() => string | null)
  readonly className: string
  readonly placement: string | undefined
  readonly onClose: () => void
}

export interface MaterialMenu {
  readonly list: HTMLElement
  readonly show: () => void
  readonly close: () => void
  readonly dispose: () => void
}

export declare function createMaterialMenu(
  host: Element,
  options: MaterialMenuOptions,
): MaterialMenu
