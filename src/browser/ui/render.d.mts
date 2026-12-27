export declare function renderMarkup(root: Element, markup: string): void
export declare function renderExistingChildren(
  root: Element,
  options?: { readonly stable?: boolean },
): void
export declare function clearRenderedNodes(
  root: Element,
  options?: { readonly stable?: boolean },
): void
export declare function renderPreparedNodes(
  root: Element,
  nodes: readonly Node[],
  options?: { readonly stable?: boolean },
): void

export declare function createButtonSource(disabled: boolean): HTMLButtonElement

export declare function createTonalButtonSource(
  label: string,
  disabled: boolean,
): HTMLButtonElement
