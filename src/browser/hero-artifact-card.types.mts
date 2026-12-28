import type { HeroArtifactCardActions } from '../components/hero/HeroArtifactCard/HeroArtifactCard.types'

export interface HeroArtifactActions extends HeroArtifactCardActions {
  readonly selectSlot: (slot: number) => void
  readonly combinationPending: () => boolean
  readonly resetCombination: () => void
}

export interface HeroArtifactCardBoundary {
  readonly mount: (grid: Element) => void
  readonly refresh: () => void
  readonly unmount: () => void
  readonly readFocus: () => string | undefined
  readonly restoreFocus: (attribute: string | undefined) => void
}
