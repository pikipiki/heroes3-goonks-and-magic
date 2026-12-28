import type {
  ServiceKey,
  RankingPlayer,
  RankingEntry,
  RankingMetric,
  RankingDetail,
} from '../services.types'

export interface KingdomRankingProps {
  readonly players: readonly RankingPlayer[]
  readonly metrics: readonly RankingMetric[]
  readonly selectedMetric?: ServiceKey
  readonly selectedPlayer?: ServiceKey
  readonly onMetric?: (key: ServiceKey) => void
  readonly onPlayer?: (key: ServiceKey) => void
  readonly details?: readonly RankingDetail[]
  readonly height?: number
}

export interface RankingEntryRowProps {
  readonly entry: RankingEntry
  readonly players: readonly RankingPlayer[]
}
