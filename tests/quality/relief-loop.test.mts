import { beforeEach, expect, it, vi } from 'vitest'

import { knownQuality } from '../../generated/web/relief/graphics/known-quality.mjs'
import { startReliefLoop } from '../../generated/web/relief/graphics/relief-loop.mjs'
import { createFakeFrames } from './relief/graphics-fixtures.mts'

import type {
  ReliefLoop,
  SizedQuality,
} from '../../src/browser/relief/contracts/graphics.types.mts'
import type { SceneMoment } from '../../src/browser/relief/contracts/relief.types.mts'

function readGravity(): undefined {
  return undefined
}

beforeEach(() => {
  knownQuality.start('light')
  knownQuality.start('high')
})

function createLoop(quality = 'high') {
  const clock = createFakeFrames()
  const resize = vi.fn<(sized: SizedQuality) => void>()
  const paint = vi.fn<(moment: SceneMoment) => void>()
  const loop: ReliefLoop = startReliefLoop({
    frames: clock.frames,
    quality,
    readGravity,
    resize,
    paint,
  })

  return { ...clock, loop, resize, paint }
}

it('paints each picture with a limited step', () => {
  const { advance, paint, resize } = createLoop()

  advance(20, 20)
  advance(3000, 3000)

  expect(resize).toHaveBeenCalledExactlyOnceWith({ quality: 'high', scale: 1 })
  expect(paint.mock.calls[1]?.[0].elapsed).toBeCloseTo(0.02, 9)
  expect(paint.mock.calls[2]?.[0].time).toBeCloseTo(0.12, 9)
})

it('leans the view when the finger slides', () => {
  const { advance, loop, paint } = createLoop()

  loop.push({ x: 1, y: 0 })
  advance(40, 20)

  expect(paint.mock.lastCall?.[0].tilt.x).toBeGreaterThan(0)
})

it('draws fewer points when the device is slow', () => {
  const { advance, resize } = createLoop()

  advance(2200, 25)

  const [reduced] = resize.mock.lastCall ?? []

  expect(reduced?.quality).toBe('high')
  expect(reduced?.scale).toBeCloseTo(0.69, 2)
})

it('keeps the 3D view, as light as possible, on a very slow device', () => {
  const { advance, isWaiting, resize } = createLoop('light')

  advance(60_000, 100)

  expect(resize).toHaveBeenLastCalledWith({ quality: 'light', scale: 0.3 })
  expect(isWaiting()).toBe(true)
})

it('opens the next view with what the device can already draw', () => {
  const { advance, loop } = createLoop()

  advance(2200, 100)
  loop.stop()

  const { resize } = createLoop()

  expect(resize).toHaveBeenCalledExactlyOnceWith({
    quality: 'high',
    scale: 0.5,
  })
})

it('stops, and forgets the pause of a hidden page', () => {
  const { advance, isWaiting, loop, resize } = createLoop()

  advance(1100, 100)
  loop.settle()
  advance(1100, 100)
  loop.stop()

  expect(resize).toHaveBeenCalledOnce()
  expect(isWaiting()).toBe(false)
})
