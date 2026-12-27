export interface AbilityFragment {
  readonly text: string
  readonly emphasis: boolean
}

export interface AbilityLine {
  readonly label: string
  readonly fragments: readonly AbilityFragment[]
}

export interface RecruitNarrativeProps {
  readonly movementLabel?: string
  readonly rangedLabel?: string
  readonly description?: string
  readonly abilityHeading: string
  readonly emptyAbilityLabel: string
  readonly abilities: readonly AbilityLine[]
}

export interface AbilityLinesProps {
  readonly lines: readonly AbilityLine[]
}
