import { expect, it } from 'vitest'
import { creatureStackCount } from '../../src/browser/creature-stack-count.mts'

it('returns a positive creature stack count', () => {
  const stackCount = creatureStackCount('creature', 7, 0)

  expect(stackCount).toBe(7)
})

it('hides a zero creature stack count', () => {
  const stackCount = creatureStackCount('creature', 0, 0)

  expect(stackCount).toBeUndefined()
})

it('hides an undefined creature stack count', () => {
  const stackCount = creatureStackCount('creature', undefined, 0)

  expect(stackCount).toBeUndefined()
})

it('hides a negative creature stack count', () => {
  const stackCount = creatureStackCount('creature', -3, 0)

  expect(stackCount).toBeUndefined()
})

it('hides a NaN creature stack count', () => {
  const stackCount = creatureStackCount('creature', Number.NaN, 0)

  expect(stackCount).toBeUndefined()
})

it('hides a positive count outside creature mode', () => {
  const stackCount = creatureStackCount('town', 7, 0)

  expect(stackCount).toBeUndefined()
})

it('hides a positive count when upgrades are available', () => {
  const stackCount = creatureStackCount('creature', 7, 2)

  expect(stackCount).toBeUndefined()
})
