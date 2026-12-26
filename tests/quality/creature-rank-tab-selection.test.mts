import { expect, it } from 'vitest'
import { creatureRankTabSelection } from '../../generated/web/creature-rank-tab-selection.mjs'

it('returns no tabs when integrated', () => {
  const tabs = creatureRankTabSelection('detail', true)

  expect(tabs).toEqual([])
})

it('selects the detail tab', () => {
  const tabs = creatureRankTabSelection('detail', false)

  expect(tabs).toEqual([
    { key: 'detail', selected: true },
    { key: 'radar', selected: false },
  ])
})

it('selects the radar tab', () => {
  const tabs = creatureRankTabSelection('radar', false)

  expect(tabs).toEqual([
    { key: 'detail', selected: false },
    { key: 'radar', selected: true },
  ])
})

it('selects no tab without a view', () => {
  const tabs = creatureRankTabSelection(undefined, false)

  expect(tabs).toEqual([
    { key: 'detail', selected: false },
    { key: 'radar', selected: false },
  ])
})
