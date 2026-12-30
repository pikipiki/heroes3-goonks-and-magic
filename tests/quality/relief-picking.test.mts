import { expect, it, vi } from 'vitest'

import { pickItem } from '../../generated/web/relief/maths/picking.mjs'
import { FRONT_CAMERA, sceneItem } from './relief/scene-fixtures.mts'

import type {
  SceneItem,
  ScreenPoint,
} from '../../src/browser/relief/contracts/relief.types.mts'

const MIDDLE = { x: 0.5, y: 0.45 }
const BACK = sceneItem({ name: 'back', place: [0, 0, 100] })
const FRONT = sceneItem({ name: 'front', place: [0, 0, 80] })

function solid(): boolean {
  return true
}

function solidBack({ name }: SceneItem): boolean {
  return name === 'back'
}

it('picks the item drawn in front', () => {
  const scene = { camera: FRONT_CAMERA, items: [BACK, FRONT] }

  expect(pickItem(MIDDLE, scene, solid)).toBe('front')
})

it('sees through the empty parts of a picture', () => {
  const scene = { camera: FRONT_CAMERA, items: [BACK, FRONT] }

  expect(pickItem(MIDDLE, scene, solidBack)).toBe('back')
  expect(pickItem(MIDDLE, scene, () => false)).toBeUndefined()
})

it('ignores faded items and items behind the camera', () => {
  const faded = { ...FRONT, opacity: 0.14 }
  const behind = sceneItem({ name: 'behind', place: [0, 0, -10] })
  const scene = { camera: FRONT_CAMERA, items: [BACK, faded, behind] }

  expect(pickItem(MIDDLE, scene, solid)).toBe('back')
})

it.each([
  { x: 0.44, y: 0.45 },
  { x: 0.56, y: 0.45 },
  { x: 0.5, y: 0.29 },
  { x: 0.5, y: 0.51 },
])('finds nothing beside the picture at $x, $y', (point) => {
  const scene = { camera: FRONT_CAMERA, items: [BACK] }

  expect(pickItem(point, scene, solid)).toBeUndefined()
})

it.each([
  { mirrored: false, across: 5 },
  { mirrored: true, across: 15 },
])('asks for the touched pixel, mirrored $mirrored', ({ mirrored, across }) => {
  const isSolid =
    vi.fn<(sceneItem: SceneItem, pixel: ScreenPoint) => boolean>(solid)
  const touched = { ...BACK, mirrored }
  const scene = { camera: FRONT_CAMERA, items: [touched] }

  pickItem({ x: 0.475, y: 0.35 }, scene, isSolid)

  expect(isSolid).toHaveBeenCalledTimes(1)
  expect(isSolid.mock.lastCall?.[0]).toBe(touched)
  expect(isSolid.mock.lastCall?.[1].x).toBeCloseTo(across, 6)
  expect(isSolid.mock.lastCall?.[1].y).toBeCloseTo(10, 6)
})
