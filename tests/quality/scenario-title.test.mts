import { describe, expect, it } from 'vitest'
import {
  isVisibleScenario,
  savedGameTitle,
  scenarioTitle,
} from '../../web/scenario-title.mjs'

describe('scenario-title', () => {
  it('decodes legacy Windows-1251 mojibake while leaving Unicode and French titles intact', () => {
    expect(scenarioTitle()).toBe('')
    expect(scenarioTitle('Герои меча и магии')).toBe('Герои меча и магии')
    expect(scenarioTitle('Château d’été')).toBe('Château d’été')
    expect(scenarioTitle('Ãåðîè 3')).toBe('Герои 3')
  })

  it('filters internal Goonk scenarios and formats saved game titles', () => {
    expect(isVisibleScenario({ name: '000 - Château Goonk' })).toBe(false)
    expect(isVisibleScenario({ name: 'Goonks' })).toBe(false)
    expect(isVisibleScenario({ name: 'Goonks Online' })).toBe(false)
    expect(isVisibleScenario({ name: 'Arrogance' })).toBe(true)

    expect(savedGameTitle({ scenario: 'Ãåðîè', name: 'Tour 4' })).toBe(
      'Герои · Tour 4',
    )
    expect(savedGameTitle({ name: 'Autosave' })).toBe('Autosave')
    expect(savedGameTitle({})).toBe('')
    expect(savedGameTitle(null)).toBe('')
  })
})
