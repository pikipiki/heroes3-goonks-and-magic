export interface RenderSnapshot {
  readonly node: Element
  readonly parent: Node | null
  readonly next: Node | null
}

export interface RenderCaches {
  readonly records: WeakMap<Element, readonly RenderSnapshot[]>
  readonly origins: WeakMap<Element, RenderSnapshot>
}
