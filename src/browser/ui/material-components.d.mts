export declare function createUIElement<
  Tag extends keyof HTMLElementTagNameMap,
>(tag: Tag): HTMLElementTagNameMap[Tag]

export declare function renderMarkup(root: Element, markup: string): void
