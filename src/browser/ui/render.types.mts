export interface MaterialRenderOptions {
  readonly stable?: boolean
}

export interface PreparedNodeRecord {
  readonly node: Element
  readonly parent: Node | null
  readonly next: ChildNode | null
}

export interface RenderCaches {
  readonly records: WeakMap<Element, readonly PreparedNodeRecord[]>
  readonly origins: WeakMap<Element, PreparedNodeRecord>
}
