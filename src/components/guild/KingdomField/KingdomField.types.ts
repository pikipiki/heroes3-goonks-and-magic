import type { GuildKingdom } from '../../../utils/thievesGuildView.types'

export interface KingdomFieldProps {
  readonly label: string
  readonly kingdoms: readonly GuildKingdom[]
  readonly color: number | null
  readonly emptyChoice?: string
  readonly onChoose: (color: number | null) => void
}
