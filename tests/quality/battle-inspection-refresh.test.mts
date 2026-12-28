import { expect, it } from 'vitest'

import {
  battleInspectionKey,
  shouldRefreshBattleInspection,
} from '../../generated/web/battle-inspection-refresh.mjs'

it('includes the locale, availability and units in the battle inspection key', () => {
  expect(battleInspectionKey('en', true, [{ id: 8 }])).toBe(
    '["en",true,[{"id":8}]]',
  )
  expect(battleInspectionKey('fr', false, [])).toBe('["fr",false,[]]')
})

it('refreshes for a changed key or on opening the battle inspection', () => {
  expect(shouldRefreshBattleInspection(undefined, 'new', true)).toBe(true)
  expect(shouldRefreshBattleInspection(null, 'new', true)).toBe(true)
  expect(shouldRefreshBattleInspection('same', 'same', false)).toBe(true)
  expect(shouldRefreshBattleInspection('same', 'same', true)).toBe(false)
})
