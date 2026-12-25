import type { GuildRankings } from '../../../utils/thievesGuildView.types'

export interface KingdomRankingsProps {
  readonly rankings: GuildRankings
  readonly label: string
  readonly heading: string
  readonly unknownLabel: string
}
