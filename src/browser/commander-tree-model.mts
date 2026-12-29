import { commanderRankDisplay } from './commander-rank-display.mjs'
import { plainGameText } from './game-text.mjs'
import { getLanguage } from './locale-state.mjs'
import { commanderSkillArt } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  CommanderAbilityState,
  CommanderTreeAbilityView,
  CommanderTreeChoiceView,
  CommanderTreeFilterOption,
  CommanderTreeIcon,
  CommanderTreePrerequisiteView,
  CommanderTreeRank,
  CommanderTreeSkillView,
  CommanderTreeToolbarView,
  CommanderTreeViewProps,
} from '../components/hero/CommanderTreeView/CommanderTreeView.types.js'
import type { MessageKey } from '../i18n/messages.js'
import type {
  CommanderAbility,
  CommanderAbilityRequirements,
  CommanderMastery,
  CommanderSkill,
  CommanderTree,
  CommanderTreeOptions,
} from './commander-tree.types.mjs'

const SKILL_KEYS: readonly MessageKey[] = [
  'commanderTree.attack',
  'commanderTree.defense',
  'commanderTree.health',
  'commanderTree.damage',
  'commanderTree.speed',
  'commanderTree.magic',
]
const ALL_SKILLS = 'all'
const LOCKED_PRIORITY = 3

function label(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

function skillName(skillId: number): string {
  const messageKey = SKILL_KEYS[skillId]

  return messageKey ? label(messageKey) : ''
}

function nameOf({ id: skillId, name }: CommanderSkill): string {
  return skillName(skillId) || name || ''
}

function iconOf(skillId: number): CommanderTreeIcon {
  const artworkUrl = commanderSkillArt(skillId)

  return { artworkUrl, skillId }
}

function findSkill(
  { skills }: Pick<CommanderTree, 'skills'>,
  skillId: number,
): CommanderSkill | undefined {
  return skills.find((skill) => skill.id === skillId)
}

function rankOf(tree: Pick<CommanderTree, 'skills'>, skillId: number): number {
  return findSkill(tree, skillId)?.rank ?? 0
}

export function commanderAbilityState(
  ability: CommanderAbilityRequirements,
  tree: CommanderMastery,
): CommanderAbilityState {
  if (ability.learned) {
    return 'learned'
  }

  const ready = ability.requires.every(
    (skillId) => rankOf(tree, skillId) >= tree.masterRank,
  )

  return ready ? 'ready' : 'locked'
}

function statusOf(
  ability: CommanderAbility,
  state: CommanderAbilityState,
): string {
  if (ability.learned) {
    return label('commanderTree.learned')
  }

  if (ability.selectable) {
    return label('commanderTree.available')
  }

  const statusKey =
    state === 'ready' ? 'commanderTree.unlocked' : 'commanderTree.locked'

  return label(statusKey)
}

function textsOf({ name, description, requires }: CommanderAbility): {
  title: string
  effect: string
} {
  const lines = plainGameText(description ?? '').split('\n')
  const [first, ...others] = lines.filter((line) => line !== '')
  if (name) {
    const effect = first === undefined ? '' : [first, ...others].join('\n')

    return { title: name, effect }
  }

  const hasTitleAndEffect = first !== undefined && others.length > 0
  if (hasTitleAndEffect) {
    const effect = others.join('\n')

    return { title: first, effect }
  }

  const requiredNames = requires.map(skillName)
  const title = requiredNames.join(' + ')
  const effect = first ?? ''

  return { title, effect }
}

function rankView(
  skill: CommanderSkill | undefined,
  maximum: number,
): CommanderTreeRank {
  const value = commanderRankDisplay(skill?.rank, maximum)
  const name = skill ? skillName(skill.id) : ''
  const label = `${name} : ${value}/${maximum}`

  return { value, maximum, label }
}

function masterySkill(
  skill: CommanderSkill,
  tree: CommanderTree,
): CommanderTreeSkillView {
  const { maxRank, selectedSkill } = tree
  const { id: skillId } = skill
  const selected = selectedSkill === skillId
  const action = selected ? 'commanderTree.selected' : 'commanderTree.improve'
  const actionLabel = label(action)
  const choice = skill.selectable
    ? { choiceId: skillId, selected, label: actionLabel }
    : undefined
  const name = nameOf(skill)
  const icon = iconOf(skillId)
  const rank = rankView(skill, maxRank)
  const valueLabel = `${skill.rank}/${maxRank}`

  return { skillId, name, icon, rank, valueLabel, choice }
}

function prerequisiteOf(
  skillId: number,
  tree: CommanderTree,
): CommanderTreePrerequisiteView {
  const { masterRank } = tree
  const name = skillName(skillId)
  const icon = iconOf(skillId)
  const isMet = rankOf(tree, skillId) >= masterRank
  const rank = rankView(findSkill(tree, skillId), masterRank)

  return { skillId, name, icon, met: isMet, rank }
}

function choiceFor(
  ability: CommanderAbility,
  tree: CommanderTree,
): CommanderTreeChoiceView | undefined {
  if (!ability.selectable || ability.learned) {
    return undefined
  }

  const { id: choiceId } = ability
  const selected = tree.selectedSkill === choiceId
  const action = selected
    ? 'commanderTree.confirmSelected'
    : 'commanderTree.chooseAbility'
  const labelText = label(action)

  return { choiceId, selected, label: labelText }
}

function abilityView(
  ability: CommanderAbility,
  tree: CommanderTree,
): CommanderTreeAbilityView {
  const { id: abilityId, requires } = ability
  const { title, effect } = textsOf(ability)
  const state = commanderAbilityState(ability, tree)
  const status = statusOf(ability, state)
  const prerequisites = requires.map((skillId) => prerequisiteOf(skillId, tree))
  const choice = choiceFor(ability, tree)

  return { abilityId, title, effect, state, status, prerequisites, choice }
}

function priorityOf(ability: CommanderAbility, tree: CommanderTree): number {
  if (ability.selectable) {
    return 0
  }

  if (commanderAbilityState(ability, tree) === 'ready') {
    return 1
  }

  return ability.learned ? 2 : LOCKED_PRIORITY
}

function missingRanks(
  { requires }: CommanderAbility,
  tree: CommanderTree,
): number {
  return requires.reduce(
    (total, skillId) =>
      total + Math.max(0, tree.masterRank - rankOf(tree, skillId)),
    0,
  )
}

function orderedAbilities(
  tree: CommanderTree,
  filter: number | null,
): readonly CommanderAbility[] {
  const matching = tree.abilities.filter(
    ({ requires }) => filter === null || requires.includes(filter),
  )

  return matching.sort((left, right) => {
    const priority = priorityOf(left, tree) - priorityOf(right, tree)
    const ranks = missingRanks(left, tree) - missingRanks(right, tree)

    return priority || ranks || left.id - right.id
  })
}

function skillOption(skill: CommanderSkill): CommanderTreeFilterOption {
  const value = String(skill.id)
  const artworkUrl = commanderSkillArt(skill.id)
  const name = nameOf(skill)

  return { value, label: name, artworkUrl }
}

function toolbarOf(
  tree: CommanderTree,
  filter: number | null,
  onFilter: CommanderTreeToolbarView['onFilter'],
): CommanderTreeToolbarView {
  const learned = tree.abilities.filter((ability) => ability.learned).length
  const selected = filter === null ? ALL_SKILLS : String(filter)
  const title = label('commanderTree.abilities')
  const filterLabel = label('commanderTree.filter')
  const allLabel = label('commanderTree.all')
  const suffix = label('commanderTree.learnedCount')
  const summary = `${learned}/${tree.abilities.length} ${suffix}`
  const skills = tree.skills.map(skillOption)
  const options = [
    { value: ALL_SKILLS, label: allLabel, artworkUrl: undefined },
    ...skills,
  ]

  return { title, filterLabel, selected, summary, options, onFilter }
}

function idleChoice(): void {}

export function commanderTreeView(
  tree: CommanderTree,
  {
    filter = null,
    expanded,
    masteryOpen = false,
    toolbarHost,
    onFilter = idleChoice,
    onSelect = idleChoice,
  }: CommanderTreeOptions,
): CommanderTreeViewProps {
  const toolbar = toolbarOf(tree, filter, onFilter)
  const introduction = label('commanderTree.introduction')
  const requirementsLabel = label('commanderTree.requirements')
  const mastered = tree.skills.filter((skill) => skill.rank >= tree.masterRank)
  const masteryLabel = label('commanderTree.mastery')
  const masteryTitle = `${mastered.length}/${tree.skills.length} ${masteryLabel}`
  const skills = tree.skills.map((skill) => masterySkill(skill, tree))
  const ordered = orderedAbilities(tree, filter)
  const abilities = ordered.map((ability) => abilityView(ability, tree))
  const selected = tree.selectedSkill ?? null
  const expandedAbilities = expanded ?? (selected === null ? [] : [selected])

  return {
    toolbarHost,
    toolbar,
    introduction,
    requirementsLabel,
    masteryTitle,
    masteryOpen,
    skills,
    abilities,
    expanded: expandedAbilities,
    onSelect,
  }
}
