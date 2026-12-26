export interface CommanderTreeIcon {
  readonly artworkUrl: string
  readonly skillId: number
}

export interface CommanderTreeRank {
  readonly value: number
  readonly maximum: number
  readonly label: string
}

export interface CommanderTreeChoiceView {
  readonly choiceId: number
  readonly selected: boolean
  readonly label: string
}

export interface CommanderTreeSkillView {
  readonly skillId: number
  readonly name: string
  readonly icon: CommanderTreeIcon
  readonly rank: CommanderTreeRank
  readonly valueLabel: string
  readonly choice: CommanderTreeChoiceView | undefined
}

export interface CommanderTreePrerequisiteView {
  readonly skillId: number
  readonly name: string
  readonly icon: CommanderTreeIcon
  readonly met: boolean
  readonly rank: CommanderTreeRank
}

export type CommanderAbilityState = 'learned' | 'locked' | 'ready'

export interface CommanderTreeAbilityView {
  readonly abilityId: number
  readonly title: string
  readonly effect: string
  readonly state: CommanderAbilityState
  readonly status: string
  readonly prerequisites: readonly CommanderTreePrerequisiteView[]
  readonly choice: CommanderTreeChoiceView | undefined
}

export interface CommanderTreeFilterOption {
  readonly value: string
  readonly label: string
  readonly artworkUrl: string | undefined
}

export interface CommanderTreeToolbarView {
  readonly title: string
  readonly filterLabel: string
  readonly selected: string
  readonly summary: string
  readonly options: readonly CommanderTreeFilterOption[]
  readonly onFilter: (skillId: number | null) => void
}

export type ChooseCommanderSkill = (choiceId: number) => void

export interface CommanderTreeViewProps {
  readonly toolbarHost: Element | undefined
  readonly toolbar: CommanderTreeToolbarView
  readonly introduction: string
  readonly masteryTitle: string
  readonly masteryOpen: boolean
  readonly skills: readonly CommanderTreeSkillView[]
  readonly requirementsLabel: string
  readonly abilities: readonly CommanderTreeAbilityView[]
  readonly expanded: readonly number[]
  readonly onSelect: (choiceId: number) => void
}
