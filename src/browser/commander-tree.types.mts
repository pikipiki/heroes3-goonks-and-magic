export interface CommanderSkill {
  readonly id: number
  readonly name?: string
  readonly rank: number
  readonly selectable?: boolean
}

export interface CommanderAbility {
  readonly id: number
  readonly name?: string
  readonly description?: string
  readonly requires: readonly number[]
  readonly learned?: boolean
  readonly selectable?: boolean
}

export interface CommanderTree {
  readonly skills: readonly CommanderSkill[]
  readonly abilities: readonly CommanderAbility[]
  readonly maxRank: number
  readonly masterRank: number
  readonly selectedSkill?: number | null
}

export type CommanderAbilityRequirements = Pick<
  CommanderAbility,
  'learned' | 'requires'
>

export type CommanderMastery = Pick<CommanderTree, 'masterRank' | 'skills'>

export interface CommanderTreeOptions {
  readonly filter?: number | null
  readonly expanded?: readonly number[] | null
  readonly masteryOpen?: boolean
  readonly toolbarHost?: HTMLElement
  readonly onFilter?: (skillId: number | null) => void
  readonly onSelect?: (choiceId: number) => void
}
