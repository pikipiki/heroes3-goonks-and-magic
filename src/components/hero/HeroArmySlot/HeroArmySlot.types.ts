import type { CreaturePortraitArtwork } from '../../creature/CreaturePortrait/CreaturePortrait.types'

export interface HeroArmyStat {
  readonly key: string
  readonly label: string
  readonly abbreviation: string | null
  readonly value: string
}

export interface HeroArmySlotUnit {
  readonly name: string
  readonly countLabel: string
  readonly shooterLabel: string | undefined
  readonly portrait: CreaturePortraitArtwork
  readonly stats: readonly HeroArmyStat[]
}

export interface HeroArmySlotProps {
  readonly slot: number
  readonly slotLabel: string
  readonly accessibleLabel: string
  readonly emptyLabel: string
  readonly selected: boolean
  readonly target: boolean
  readonly unit: HeroArmySlotUnit | null
  readonly paintCanvas: (canvas: HTMLCanvasElement) => void
}

export interface HeroArmySlotStatsProps {
  readonly statsId: string
  readonly stats: readonly HeroArmyStat[]
}

export interface FilledHeroArmySlotProps {
  readonly accessibleLabel: string
  readonly statsId: string
  readonly unit: HeroArmySlotUnit
  readonly paintCanvas: HeroArmySlotProps['paintCanvas']
}
