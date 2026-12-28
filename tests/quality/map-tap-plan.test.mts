import { expect, it } from 'vitest'

import { describeMapTap } from '../../generated/web/map-tap-plan.mjs'

const ORIGIN = { x: 0, y: 0 }
const NEARBY = { x: 3, y: 4 }
const ON_LIMIT = { x: 16, y: 0 }

it('previews the route on the first tap and at the exact confirmation limit', () => {
  expect(describeMapTap(true, null, ORIGIN, true)).toEqual({
    move: false,
    beginMovement: false,
    preview: true,
  })
  expect(describeMapTap(true, ORIGIN, ON_LIMIT, true)).toEqual({
    move: false,
    beginMovement: false,
    preview: true,
  })
})

it('confirms an existing route only when a second tap is near the first', () => {
  expect(describeMapTap(true, ORIGIN, NEARBY, true)).toEqual({
    move: true,
    beginMovement: false,
    preview: false,
  })
  expect(describeMapTap(true, ORIGIN, NEARBY, false)).toEqual({
    move: false,
    beginMovement: true,
    preview: false,
  })
})

it('begins movement tracking and previews the route in one-tap mode', () => {
  expect(describeMapTap(false, ORIGIN, ORIGIN, true)).toEqual({
    move: false,
    beginMovement: true,
    preview: true,
  })
})
