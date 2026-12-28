import { expect, it } from 'vitest'

import {
  battleQuickPressDeadline,
  isBattleQuickPressAllowed,
} from '../../generated/web/battle-quick-press.mjs'

it('blocks quick presses until the deadline and while spell recovery is pending', () => {
  expect(isBattleQuickPressAllowed(true, 900, 600)).toBe(false)
  expect(isBattleQuickPressAllowed(false, 599, 600)).toBe(false)
  expect(isBattleQuickPressAllowed(false, 600, 600)).toBe(true)
  expect(isBattleQuickPressAllowed(false, 601, 600)).toBe(true)
})

it('computes the next quick press deadline from the time of the order', () => {
  expect(battleQuickPressDeadline(250)).toBe(850)
})
