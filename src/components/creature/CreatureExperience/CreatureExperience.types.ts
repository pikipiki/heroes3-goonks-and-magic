import type { CreatureStatDisplayRow } from '../CreatureStats/CreatureStats.types'
import type { AbilityLine } from '../RecruitNarrative/RecruitNarrative.types'

export interface CreatureExperienceProgressView {
  readonly label: string
  readonly percent: number
}

export interface CreatureExperienceProps {
  readonly stats: readonly CreatureStatDisplayRow[] | null
  readonly sectionLabel: string
  readonly rankLabel: string
  readonly rank: number
  readonly maximumRank: number
  readonly experienceText: string
  readonly progress: CreatureExperienceProgressView | null
  readonly bonusesLabel: string
  readonly bonuses: readonly AbilityLine[]
  readonly hasPreview: boolean
}
