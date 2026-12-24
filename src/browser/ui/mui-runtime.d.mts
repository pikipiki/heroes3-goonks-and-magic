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
