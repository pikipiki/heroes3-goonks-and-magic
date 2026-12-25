import { expect, it } from 'vitest'
import { wogRuleChoices } from './wogRuleChoices'

const TROOP_EXPERIENCE = 1
const MAP_RULES = 73

it('offers the map, on and off for a rule', () => {
  expect(wogRuleChoices(TROOP_EXPERIENCE)).toEqual([
    { value: -1, label: 'rules.map' },
    { value: 1, label: 'rules.on' },
    { value: 0, label: 'rules.off' },
  ])
})

it('offers the seven modes of the map rules', () => {
  expect(wogRuleChoices(MAP_RULES)).toEqual([
    { value: -1, label: 'rules.map' },
    { value: 0, label: 'rules.withDefaults' },
    { value: 1, label: 'rules.withoutDefaults' },
    { value: 2, label: 'rules.selected' },
    { value: 3, label: 'rules.twoRandom' },
    { value: 4, label: 'rules.twoSelected' },
    { value: 5, label: 'rules.none' },
  ])
})
