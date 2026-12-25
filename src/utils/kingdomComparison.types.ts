import type { RadarModel } from '../browser/ui/radar-runtime.mjs'
import type { GuildKingdom } from './thievesGuildView.types'

export interface KingdomComparison {
  readonly kingdoms: readonly GuildKingdom[]
  readonly status: string
  readonly facts: readonly string[]
  readonly chart: RadarModel | null
}
