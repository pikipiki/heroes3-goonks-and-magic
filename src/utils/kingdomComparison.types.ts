import type { RadarModel } from '../browser/ui/radar-runtime.mjs'
import type { GuildKingdom } from './thievesGuildView.types'

export interface KingdomComparison {
  readonly kingdoms: readonly GuildKingdom[]
  readonly status: string
  readonly facts: readonly string[]
  readonly chart: RadarModel | null
}

export interface ComparedKingdom extends GuildKingdom {
  readonly place: number
}

export interface KnownLine {
  readonly label: string
  readonly ranks: readonly number[]
}
