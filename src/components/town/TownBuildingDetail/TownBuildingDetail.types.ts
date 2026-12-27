import type { CreaturePortraitArtwork } from '../../creature/CreaturePortrait/CreaturePortrait.types'

export interface TownBuildingCreatureBenefit {
  readonly kind: 'creature'
  readonly label: string
  readonly name: string
  readonly portrait: CreaturePortraitArtwork
}

export interface TownBuildingGrowthBenefit {
  readonly kind: 'growth'
  readonly label: string
  readonly amount: string
}

export type TownBuildingBenefit =
  TownBuildingCreatureBenefit | TownBuildingGrowthBenefit

export interface TownBuildingDetailBlocker {
  readonly kind: 'prerequisite' | 'reason'
  readonly instruction: string
  readonly buildingName: string
}

export interface TownBuildingDetailProps {
  readonly title: string
  readonly artworkUrl: string | undefined
  readonly effects: readonly string[]
  readonly effectsHeading: string
  readonly benefit: TownBuildingBenefit | undefined
  readonly benefitHeading: string
  readonly blocker: TownBuildingDetailBlocker | undefined
  readonly paintCanvas: (canvas: HTMLCanvasElement) => void
}
