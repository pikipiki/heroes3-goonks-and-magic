import { expect, it } from 'vitest'

import {
  pushTilt,
  readGravity,
  START_TILT,
  stepTilt,
} from '../../generated/web/relief/maths/tilt.mjs'
import demo from './relief/demo-maths.json' with { type: 'json' }

it('leans like the demo, reading after reading', () => {
  let state = START_TILT

  for (const [index, reading] of demo.tilt.readings.entries()) {
    const expected = demo.tilt.states[index]
    const pushed = reading.push ? pushTilt(state, reading.push) : state

    state = stepTilt(
      pushed,
      readGravity(reading.beta, reading.gamma),
      reading.elapsed,
    )

    for (const axis of [0, 1, 2]) {
      expect(state.gravity?.[axis]).toBeCloseTo(
        expected?.gravity[axis] ?? NaN,
        9,
      )
      expect(state.rest?.[axis]).toBeCloseTo(expected?.rest[axis] ?? NaN, 9)
    }

    expect(state.push.x).toBeCloseTo(expected?.push.x ?? NaN, 9)
    expect(state.push.y).toBeCloseTo(expected?.push.y ?? NaN, 9)
    expect(state.lean.x).toBeCloseTo(expected?.lean.x ?? NaN, 9)
    expect(state.lean.y).toBeCloseTo(expected?.lean.y ?? NaN, 9)
  }
})

it('stays still without a sensor', () => {
  const later = stepTilt(stepTilt(START_TILT, undefined, 0.5), undefined, 3)

  expect(later).toEqual(START_TILT)
})

it('follows the finger without a sensor, then comes back', () => {
  const pushed = stepTilt(pushTilt(START_TILT, { x: 1, y: -1 }), undefined, 0.1)
  const later = stepTilt(pushed, undefined, 10)

  expect(pushed.lean.x).toBeGreaterThan(0.5)
  expect(pushed.lean.y).toBeLessThan(-0.5)
  expect(stepTilt(later, undefined, 10).lean.x).toBeCloseTo(0, 6)
})

it('adds the pushes of the finger', () => {
  const pushed = pushTilt(pushTilt(START_TILT, { x: 1, y: 2 }), { x: 3, y: -1 })

  expect(pushed.push).toEqual({ x: 4, y: 1 })
})

it('never leans beyond its limits', () => {
  const right = stepTilt(pushTilt(START_TILT, { x: 90, y: 90 }), undefined, 100)
  const left = stepTilt(
    pushTilt(START_TILT, { x: -90, y: -90 }),
    undefined,
    100,
  )

  expect(right.lean.x).toBeCloseTo(2.6, 9)
  expect(right.lean.y).toBeCloseTo(1.6, 9)
  expect(left.lean.x).toBeCloseTo(-2.6, 9)
  expect(left.lean.y).toBeCloseTo(-1.6, 9)
})

it('keeps the last known gravity when a reading is missing', () => {
  const known = stepTilt(START_TILT, readGravity(45, 0), 0.1)
  const later = stepTilt(known, undefined, 0.1)

  expect(later.gravity).toEqual(known.gravity)
})

it.each([
  { beta: null, gamma: 4 },
  { beta: 4, gamma: null },
  { beta: null, gamma: null },
])('reads no gravity from beta $beta and gamma $gamma', ({ beta, gamma }) => {
  expect(readGravity(beta, gamma)).toBeUndefined()
})
