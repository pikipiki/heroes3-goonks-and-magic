export interface HeroArtifactInventoryBoundary {
  readonly mount: (grid: Element) => void
  readonly unmount: () => void
  readonly readFocus: () => number | undefined
  readonly restoreFocus: (slot: number | undefined) => void
}
