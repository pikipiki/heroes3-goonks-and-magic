import type { StateSource } from '../../../browser/engine/state-store.types.mjs'

export interface HeroArmyPortraitCanvas {
  readonly kind: 'canvas'
  readonly creatureId: string
  readonly creatureKey: string
  readonly label: string
}

export interface HeroArmyPortraitImage {
  readonly kind: 'image'
  readonly source: string
  readonly alt: string
  readonly fallback: HeroArmyPortraitCanvas
}

export type HeroArmyPortrait = HeroArmyPortraitCanvas | HeroArmyPortraitImage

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
  readonly portrait: HeroArmyPortrait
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

export interface HeroArmySlotsProps {
  readonly state: StateSource<readonly HeroArmySlotProps[]>
}

export interface HeroArmySlotPortraitProps {
  readonly portrait: HeroArmyPortrait
  readonly paintCanvas: HeroArmySlotProps['paintCanvas']
}

export interface HeroArmySlotCanvasProps {
  readonly portrait: HeroArmyPortraitCanvas
  readonly paintCanvas: HeroArmySlotProps['paintCanvas']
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
