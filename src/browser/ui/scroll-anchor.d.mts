export interface ScrollAnchor {
  readonly begin: () => void
  readonly restore: () => void
}

export declare function createScrollAnchor(root: Element): ScrollAnchor
