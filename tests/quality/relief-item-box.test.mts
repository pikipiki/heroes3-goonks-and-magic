import { expect, it } from 'vitest'

import { itemBox } from '../../generated/web/relief/maths/item-box.mjs'
import { FRONT_CAMERA, sceneItem } from './relief/scene-fixtures.mts'

it('surrounds a picture standing on its place', () => {
  const shown = itemBox(sceneItem({ place: [0, 0, 100] }), FRONT_CAMERA)

  expect(shown?.left).toBeCloseTo(0.45, 9)
  expect(shown?.right).toBeCloseTo(0.55, 9)
  expect(shown?.top).toBeCloseTo(0.3, 9)
  expect(shown?.bottom).toBeCloseTo(0.5, 9)
  expect(shown?.distance).toBeCloseTo(100, 9)
})

it('makes a farther picture smaller and a larger scale bigger', () => {
  const distant = itemBox(sceneItem({ place: [0, 0, 200] }), FRONT_CAMERA)
  const large = itemBox(
    sceneItem({ place: [0, 0, 200], scale: 2 }),
    FRONT_CAMERA,
  )

  expect(distant?.left).toBeCloseTo(0.475, 9)
  expect(distant?.top).toBeCloseTo(0.4, 9)
  expect(large?.left).toBeCloseTo(0.45, 9)
  expect(large?.top).toBeCloseTo(0.3, 9)
})

it.each([0, -50])('gives no box at distance %s', (away) => {
  expect(
    itemBox(sceneItem({ place: [0, 0, away] }), FRONT_CAMERA),
  ).toBeUndefined()
})
