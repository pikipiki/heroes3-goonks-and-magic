import type { CreatureStatDisplayRow } from '../CreatureStats/CreatureStats.types'
import type { AbilityLine } from '../RecruitNarrative/RecruitNarrative.types'

export type CreatureInspectionDescriptionProps = {
  readonly rows: readonly CreatureStatDisplayRow[]
  readonly description: string
  readonly abilityHeading: string
  readonly emptyAbilityLabel: string
  readonly abilities: readonly AbilityLine[]
  readonly spells: Readonly<{
    heading: string
    effects: readonly string[]
  }> | null
}
