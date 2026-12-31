import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { createReliefReturn } from '../../generated/web/relief-return.mjs'

const clock = vi.fn<() => number>()

beforeEach(() => {
  clock.mockReturnValue(100_000)
  vi.spyOn(performance, 'now').mockImplementation(clock)
})

afterEach(() => {
  vi.restoreAllMocks()
})

it('is overdue when a lost picture does not come back', () => {
  const comeback = createReliefReturn()

  expect(comeback.isOverdue()).toBe(false)

  comeback.note(false)
  clock.mockReturnValue(101_000)

  expect(comeback.isOverdue()).toBe(false)

  clock.mockReturnValue(101_300)

  expect(comeback.isOverdue()).toBe(true)

  comeback.note(true)

  expect(comeback.isOverdue()).toBe(false)
})

it('rests a little longer before each new try, then gives up', () => {
  const comeback = createReliefReturn()

  expect(comeback.tryLater('lost')).toBe(true)

  clock.mockReturnValue(100_999)

  expect(comeback.isResting()).toBe(true)

  clock.mockReturnValue(101_000)

  expect(comeback.isResting()).toBe(false)

  const answers = [2, 3, 4, 5, 6, 7].map(() => comeback.tryLater('lost'))

  expect(answers).toEqual([true, true, true, true, true, false])
})

it('forgets old losses after a calm minute', () => {
  const comeback = createReliefReturn()
  const losses = [1, 2, 3, 4, 5, 6, 7]

  losses.forEach(() => comeback.tryLater('lost'))

  expect(comeback.tryLater('lost')).toBe(false)

  clock.mockReturnValue(200_000)

  expect(comeback.tryLater('lost')).toBe(true)
})

it('gives up at once when the device never showed the 3D', () => {
  const comeback = createReliefReturn()

  expect(comeback.tryLater('webgl')).toBe(false)
  expect(comeback.tryLater('memory')).toBe(false)

  comeback.note(true)

  expect(comeback.tryLater('failed')).toBe(false)
  expect(comeback.tryLater('webgl')).toBe(true)
})
