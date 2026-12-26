import {
  chooseDeploymentSlot,
  clampDeploymentCount,
  isValidDeploymentCount,
} from '../../generated/web/troop-deployment-selection.mjs'
import { expect, it } from 'vitest'

const BLOCKED = { slot: 1, maximum: 0 }
const FIRST_AVAILABLE = { slot: 4, maximum: 5 }
const SECOND_AVAILABLE = { slot: 2, maximum: 3 }
const TROOPS = [BLOCKED, FIRST_AVAILABLE, SECOND_AVAILABLE]

it('prefers the requested deployable slot and otherwise keeps native order', () => {
  expect(chooseDeploymentSlot(TROOPS, SECOND_AVAILABLE.slot)).toBe(
    SECOND_AVAILABLE.slot,
  )
  expect(chooseDeploymentSlot(TROOPS, BLOCKED.slot)).toBe(FIRST_AVAILABLE.slot)
  expect(chooseDeploymentSlot(TROOPS, 0)).toBe(FIRST_AVAILABLE.slot)
  expect(chooseDeploymentSlot([{ slot: 0, maximum: 1 }], 0)).toBe(0)
})

it('has no choice when the engine omits the list or has no deployable slot', () => {
  expect(chooseDeploymentSlot(undefined, 0)).toBeUndefined()
  expect(chooseDeploymentSlot(null, 0)).toBeUndefined()
  expect(chooseDeploymentSlot([], 0)).toBeUndefined()
  expect(chooseDeploymentSlot([BLOCKED], BLOCKED.slot)).toBeUndefined()
  expect(chooseDeploymentSlot([{ slot: 0, maximum: -1 }], 0)).toBeUndefined()
})

it('bounds a remembered count after the engine changes the available stock', () => {
  expect(clampDeploymentCount(0, 5)).toBe(1)
  expect(clampDeploymentCount(2, 5)).toBe(2)
  expect(clampDeploymentCount(9, 5)).toBe(5)
  expect(clampDeploymentCount(3, 0)).toBe(1)
  expect(clampDeploymentCount(3, -1)).toBe(1)
})

it('accepts both ends of a positive whole-number draft', () => {
  expect(isValidDeploymentCount(1, 5)).toBe(true)
  expect(isValidDeploymentCount(5, 5)).toBe(true)
  expect(isValidDeploymentCount(1, 0)).toBe(false)
  expect(isValidDeploymentCount(Number(''), 5)).toBe(false)
  expect(isValidDeploymentCount(6, 5)).toBe(false)
  expect(isValidDeploymentCount(1.5, 5)).toBe(false)
  expect(isValidDeploymentCount(Number.NaN, 5)).toBe(false)
  expect(isValidDeploymentCount(Number.POSITIVE_INFINITY, 5)).toBe(false)
})
