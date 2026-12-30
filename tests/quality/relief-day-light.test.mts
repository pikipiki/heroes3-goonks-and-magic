import { expect, it } from 'vitest'

import { dayLightAt } from '../../generated/web/relief/maths/day-light.mjs'
import demo from './relief/demo-maths.json' with { type: 'json' }

it.each(demo.light)('lights hour $hour like the demo', (expected) => {
  const light = dayLightAt(expected.hour, 0.5)
  const level = Math.cos(expected.elevation)

  for (const channel of [0, 1, 2]) {
    expect(light.sunColour[channel]).toBeCloseTo(
      expected.sunColour[channel] ?? NaN,
      9,
    )
    expect(light.shadeColour[channel]).toBeCloseTo(
      expected.shadeColour[channel] ?? NaN,
      9,
    )
    expect(light.skyColour[channel]).toBeCloseTo(
      expected.skyColour[channel] ?? NaN,
      9,
    )
    expect(light.hazeColour[channel]).toBeCloseTo(
      expected.hazeColour[channel] ?? NaN,
      9,
    )
  }

  expect(light.night).toBeCloseTo(expected.night, 9)
  expect(light.towardsSun[0]).toBeCloseTo(Math.sin(0.5) * level, 9)
  expect(light.towardsSun[1]).toBeCloseTo(Math.sin(expected.elevation), 9)
  expect(light.towardsSun[2]).toBeCloseTo(-Math.cos(0.5) * level, 9)
})

it('keeps the first and last light outside the day', () => {
  expect(dayLightAt(-1, 0)).toEqual(dayLightAt(0, 0))
  expect(dayLightAt(2, 0)).toEqual(dayLightAt(1, 0))
})
