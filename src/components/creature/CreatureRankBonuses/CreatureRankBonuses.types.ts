export type CreatureRankBonusTone = 'success' | 'error'

export interface CreatureRankBonusChange {
  readonly key?: string
  readonly label: string
  readonly tone: CreatureRankBonusTone
}

export interface CreatureRankBonusesProps {
  readonly label: string
  readonly changes: readonly CreatureRankBonusChange[]
}
