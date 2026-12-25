import { expect, it } from 'vitest'
import { readWogRules } from './wog-rules'

it('reads each WoG rule in the chosen language', () => {
  expect(readWogRules('fr')[0]?.title).toBe('Commandants')
  expect(readWogRules('en')[0]?.title).toBe('Commanders')
})

it('describes the same number of rules in both languages', () => {
  expect(readWogRules('en')).toHaveLength(readWogRules('fr').length)
})
