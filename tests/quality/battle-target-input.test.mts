import { expect, it } from 'vitest'

import {
  parseBattleTargetValue,
  resolveBattleTargetSide,
} from '../../generated/web/battle-target-input.mjs'

it('restricts target selection to allies during tactics', () => {
  expect(resolveBattleTargetSide(true, 'enemies')).toBe('allies')
  expect(resolveBattleTargetSide(false, 'enemies')).toBe('enemies')
})

it('preserves empty, missing and additional target fields', () => {
  expect(parseBattleTargetValue('')).toBeNull()
  expect(parseBattleTargetValue('0,-2')).toEqual({ x: 0, y: -2 })
  expect(parseBattleTargetValue('1,')).toEqual({ x: 1, y: 0 })
  expect(parseBattleTargetValue('1')).toEqual({ x: 1, y: undefined })
  expect(parseBattleTargetValue('1,2,3')).toEqual({ x: 1, y: 2 })
})
