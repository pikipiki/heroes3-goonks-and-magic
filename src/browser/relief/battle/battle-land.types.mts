import type { LandKind } from '../contracts/battle.types.mjs'
import type {
  Flora,
  LandPen,
  LandSpot,
  PlantCounts,
} from '../nature/nature.types.mjs'

export type PlantName = Exclude<keyof PlantCounts, 'grass' | 'reeds'>

export type PlantLand = (brush: LandPen, spot: LandSpot, flora: Flora) => void

export interface LandRing {
  readonly nearest: number
  readonly farthest: number
  readonly room: number
}

export interface LandChoice {
  readonly kind: LandKind
  readonly isSiege: boolean
  readonly isWide: boolean
  readonly share: number
}
