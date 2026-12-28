import type { ArtifactSwapReturn } from './artifact-swap-return.mjs'
import type { HeroSession } from './hero-sheet-data.mjs'

export interface HeroArtifactActionOptions {
  readonly session: HeroSession
  readonly panel: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
  readonly swapReturn: ArtifactSwapReturn
  readonly render: () => void
  readonly refreshArtifactCard: () => void
}

export interface HeroArtifactInteraction {
  pickedSource: number | null
  combining: boolean
}
