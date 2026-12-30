import { expect, it } from 'vitest'

import { weekHour } from '../../generated/web/relief/maths/week-hour.mjs'

it.each([
  { weekday: 1, hour: 0.1 },
  { weekday: 2, hour: 0.2 },
  { weekday: 4, hour: 0.4 },
  { weekday: 7, hour: 0.7 },
])('moves day $weekday of the week to hour $hour', ({ weekday, hour }) => {
  expect(weekHour(weekday)).toBeCloseTo(hour, 10)
})

it.each([
  { weekday: 0, hour: 0.1 },
  { weekday: -3, hour: 0.1 },
  { weekday: 8, hour: 0.7 },
  { weekday: Infinity, hour: 0.7 },
  { weekday: NaN, hour: 0.1 },
])('keeps day $weekday inside the week', ({ weekday, hour }) => {
  expect(weekHour(weekday)).toBeCloseTo(hour, 10)
})
