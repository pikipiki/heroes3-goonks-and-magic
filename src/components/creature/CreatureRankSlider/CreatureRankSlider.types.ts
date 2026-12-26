export interface CreatureRankSliderProps {
  readonly accessibleLabel: string
  readonly rank: number
  readonly maximumRank: number
  readonly onRankChange: (rank: number) => void
}
