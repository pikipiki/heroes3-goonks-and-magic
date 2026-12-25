import type { WogRuleChoice } from './wogRuleChoices.types'

const MAP_RULE_MODE = 73

const SWITCH_CHOICES: readonly WogRuleChoice[] = [
  { value: -1, label: 'rules.map' },
  { value: 1, label: 'rules.on' },
  { value: 0, label: 'rules.off' },
]

const MODE_CHOICES: readonly WogRuleChoice[] = [
  { value: -1, label: 'rules.map' },
  { value: 0, label: 'rules.withDefaults' },
  { value: 1, label: 'rules.withoutDefaults' },
  { value: 2, label: 'rules.selected' },
  { value: 3, label: 'rules.twoRandom' },
  { value: 4, label: 'rules.twoSelected' },
  { value: 5, label: 'rules.none' },
]

export function wogRuleChoices(index: number): readonly WogRuleChoice[] {
  return index === MAP_RULE_MODE ? MODE_CHOICES : SWITCH_CHOICES
}
