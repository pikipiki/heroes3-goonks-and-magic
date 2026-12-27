import type {
  CreatureRankBonusChange,
  CreatureRankBonusesProps,
} from '../CreatureRankBonuses/CreatureRankBonuses.types'

export interface CreatureRankStatProgress {
  readonly value: number
  readonly buffer: number
  readonly label: string
}

export interface CreatureRankStatRow {
  readonly name: string
  readonly short: string
  readonly value: number | string
  readonly gain: CreatureRankBonusChange | null
  readonly progress: CreatureRankStatProgress
}

export interface CreatureRankDetailsProps {
  readonly label: string
  readonly rows: readonly CreatureRankStatRow[]
  readonly bonuses: CreatureRankBonusesProps
}
