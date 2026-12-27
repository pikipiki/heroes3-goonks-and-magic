import { expect, it } from 'vitest'

import { selectMenuGeometry } from '../../generated/web/ui/adaptive-select-geometry.mjs'

const NEAR_BOTTOM = {
  measuredTop: 700,
  measuredBottom: 740,
  viewportHeight: 844,
  optionCount: 20,
}
const EQUAL_SPACE = {
  measuredTop: 90,
  measuredBottom: 110,
  viewportHeight: 200,
  optionCount: 20,
}

it('opens above a long select near the bottom unless the direction is forced', () => {
  const preferred = selectMenuGeometry({ ...NEAR_BOTTOM, direction: 'auto' })
  const down = selectMenuGeometry({ ...NEAR_BOTTOM, direction: 'down' })
  const above = selectMenuGeometry({ ...NEAR_BOTTOM, direction: 'up' })

  expect(preferred).toEqual({ opensDown: false, availableHeight: 688 })
  expect(down).toEqual({ opensDown: true, availableHeight: 92 })
  expect(above).toEqual(preferred)
})

it('opens below when the options fit or the available heights tie', () => {
  const shortMenu = selectMenuGeometry({ ...NEAR_BOTTOM, optionCount: 1 })
  const tied = selectMenuGeometry(EQUAL_SPACE)

  expect(shortMenu).toEqual({ opensDown: true, availableHeight: 92 })
  expect(tied).toEqual({ opensDown: true, availableHeight: 78 })
})

it('uses a minimal height while a trigger rectangle is unavailable', () => {
  const geometry = selectMenuGeometry({
    ...EQUAL_SPACE,
    measuredTop: undefined,
    measuredBottom: null,
  })

  expect(geometry).toEqual({ opensDown: true, availableHeight: 1 })
})
