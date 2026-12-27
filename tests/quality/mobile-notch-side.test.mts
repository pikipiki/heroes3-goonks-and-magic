import { expect, it } from 'vitest'

import { viewportNotchSide } from '../../generated/web/mobile-notch-side.mjs'

const RIGHT_LANDSCAPE = { angle: 90, type: 'landscape-secondary' }
const LEFT_LANDSCAPE = { angle: 90, type: 'landscape-primary' }
const UNKNOWN_ROTATION = Number.NaN
const RIGHT_ANGLE = 270
const NEGATIVE_RIGHT_ANGLE = -90

it('centres the viewport notch above portrait content', () => {
  expect(viewportNotchSide(false, RIGHT_ANGLE, RIGHT_LANDSCAPE)).toBe('top')
})

it('preserves physical orientation angle priority in landscape', () => {
  const alternateScreen = { angle: RIGHT_ANGLE, type: 'landscape-primary' }

  expect(viewportNotchSide(true, NEGATIVE_RIGHT_ANGLE, LEFT_LANDSCAPE)).toBe(
    'right',
  )
  expect(viewportNotchSide(true, RIGHT_ANGLE, LEFT_LANDSCAPE)).toBe('right')
  expect(viewportNotchSide(true, 0, alternateScreen)).toBe('left')
  expect(viewportNotchSide(true, UNKNOWN_ROTATION, alternateScreen)).toBe(
    'left',
  )
  expect(viewportNotchSide(true, undefined, alternateScreen)).toBe('right')
})

it('uses the screen direction and handles missing orientation readings', () => {
  expect(viewportNotchSide(true, 0, RIGHT_LANDSCAPE)).toBe('right')
  expect(viewportNotchSide(true, undefined, LEFT_LANDSCAPE)).toBe('left')
  expect(viewportNotchSide(true, undefined)).toBe('left')
})
