import { expect, it } from 'vitest'

import {
  groundAt,
  projectPoint,
} from '../../generated/web/relief/maths/projection.mjs'
import demo from './relief/demo-maths.json' with { type: 'json' }

import type {
  CameraFrame,
  Vector,
} from '../../src/browser/relief/contracts/relief.types.mts'

type DemoFrame = (typeof demo.camera)[number]['frame']

function vectorOf(numbers: readonly number[]): Vector {
  const [across = NaN, upward = NaN, away = NaN] = numbers

  return [across, upward, away]
}

function cameraOf(frame: DemoFrame): CameraFrame {
  const place = vectorOf(frame.place)
  const right = vectorOf(frame.right)
  const upward = vectorOf(frame.upward)
  const forward = vectorOf(frame.forward)
  const { lens, shift } = frame

  return { place, right, upward, forward, lens, shift }
}

it.each(demo.camera)(
  'places points on the screen like the demo at pitch $view.pitch',
  ({ frame, points }) => {
    const camera = cameraOf(frame)

    for (const { point, seen } of points) {
      const projected = projectPoint(vectorOf(point), camera)

      expect(projected.x).toBeCloseTo(seen.x, 8)
      expect(projected.y).toBeCloseTo(seen.y, 8)
      expect(projected.distance).toBeCloseTo(seen.distance, 6)
    }
  },
)

it.each(demo.camera)(
  'finds the ground under a finger like the demo at pitch $view.pitch',
  ({ frame, touches }) => {
    const camera = cameraOf(frame)

    for (const { touch, ground } of touches) {
      const found = groundAt(touch, camera)

      expect(found === undefined).toBe(ground === null)
      expect(found?.[0] ?? 0).toBeCloseTo(ground?.[0] ?? 0, 5)
      expect(found?.[1] ?? 0).toBeCloseTo(0, 9)
      expect(found?.[2] ?? 0).toBeCloseTo(ground?.[2] ?? 0, 5)
    }
  },
)

it('finds no ground when the finger points at the sky or the horizon', () => {
  const camera: CameraFrame = {
    place: [0, 100, 0],
    right: [1, 0, 0],
    upward: [0, 1, 0],
    forward: [0, 0, 1],
    lens: { x: 1, y: 1 },
    shift: { x: 0, y: 0 },
  }

  expect(groundAt({ x: 0.5, y: 0.1 }, camera)).toBeUndefined()
  expect(groundAt({ x: 0.5, y: 0.5 }, camera)).toBeUndefined()
  expect(groundAt({ x: 0.5, y: 0.505 }, camera)).toBeUndefined()
})
