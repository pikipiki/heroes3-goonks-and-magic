import { expect, it } from 'vitest'

import { buildingProjectControls } from '../../generated/web/building-project-controls.mjs'
import { selectHeroHirePreview } from '../../generated/web/hero-hire-preview.mjs'
import {
  kingdomRadarHeight,
  kingdomRadarLabel,
} from '../../generated/web/kingdom-radar-labels.mjs'
import { selectKingdomRankingMetric } from '../../generated/web/kingdom-ranking-selection.mjs'
import { scenarioCardCaption } from '../../generated/web/scenario-card-caption.mjs'

const INCOME = { id: 'income', name: 'Income' }
const LAND = { id: 'land', name: 'Land' }
const ALIASES = { 'Wood and ore': 'Wood / ore', 'Allowed empty': '' }

it('keeps selection and construction independently available', () => {
  expect(buildingProjectControls(false, false, false, true)).toEqual({
    selected: false,
    selectionDisabled: true,
    buildDisabled: true,
  })
  expect(buildingProjectControls(true, true, true, false)).toEqual({
    selected: true,
    selectionDisabled: false,
    buildDisabled: true,
  })
  expect(buildingProjectControls(true, false, true, true)).toEqual({
    selected: true,
    selectionDisabled: true,
    buildDisabled: false,
  })
})

it('preserves a tavern preview and treats falsy or missing previews as empty', () => {
  expect(selectHeroHirePreview('equipment', { equipment: 'Pack' })).toBe('Pack')
  expect(selectHeroHirePreview('spells', {})).toBeUndefined()
  expect(selectHeroHirePreview('skills', { skills: 0 })).toBeUndefined()
})

it('prefers the requested kingdom metric and uses the first when absent', () => {
  expect(selectKingdomRankingMetric([INCOME, LAND], 'land')).toBe(LAND)
  expect(selectKingdomRankingMetric([INCOME, LAND], 'missing')).toBe(INCOME)
  expect(selectKingdomRankingMetric([], undefined)).toBeUndefined()
})

it('uses only supplied radar aliases and preserves unknown or empty labels', () => {
  expect(kingdomRadarLabel('Wood and ore', ALIASES)).toBe('Wood / ore')
  expect(kingdomRadarLabel('Unknown', ALIASES)).toBe('Unknown')
  expect(kingdomRadarLabel('constructor', ALIASES)).toBe('constructor')
  expect(kingdomRadarLabel('Allowed empty', ALIASES)).toBe('Allowed empty')
  expect(kingdomRadarHeight(132)).toBe(140)
  expect(kingdomRadarHeight(375)).toBe(375)
})

it('keeps zero, renders absent scenario fields as empty and retains faction labels', () => {
  expect(scenarioCardCaption('S', 0, 'players', '')).toEqual({
    faction: undefined,
    text: 'S · 0 players',
  })
  expect(scenarioCardCaption(undefined, null, 'joueurs', 'Tour')).toEqual({
    faction: 'Tour',
    text: ' ·  joueurs',
  })
  expect(scenarioCardCaption(24, '8', 'joueurs', undefined)).toEqual({
    faction: undefined,
    text: '24 · 8 joueurs',
  })
})
