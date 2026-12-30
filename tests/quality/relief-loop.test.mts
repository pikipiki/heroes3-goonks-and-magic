import { expect, it, vi } from 'vitest'

import { startReliefLoop } from '../../generated/web/relief/graphics/relief-loop.mjs'
import { createFakeFrames } from './relief/graphics-fixtures.mts'

import type { ReliefLoop } from '../../src/browser/relief/contracts/graphics.types.mts'
import type { SceneMoment } from '../../src/browser/relief/contracts/relief.types.mts'

function readGravity(): undefined {
  return undefined
}

function createLoop(quality = 'high') {
  const clock = createFakeFrames()
  const resize = vi.fn()
  const leave = vi.fn()
  const paint = vi.fn<(moment: SceneMoment) => void>()
  const loop: ReliefLoop = startReliefLoop({
    frames: clock.frames,
    quality,
    readGravity,
    resize,
    paint,
    leave,
  })

  return { ...clock, loop, resize, leave, paint }
}

it('paints each picture with a limited step', () => {
  const { advance, paint, resize } = createLoop()

  advance(20, 20)
  advance(3000, 3000)

  expect(resize).toHaveBeenCalledExactlyOnceWith({ quality: 'high', scale: 1 })
  expect(paint.mock.calls[0]?.[0].elapsed).toBeCloseTo(0.02, 9)
  expect(paint.mock.calls[1]?.[0].time).toBeCloseTo(0.12, 9)
})

it('leans the view when the finger slides', () => {
  const { advance, loop, paint } = createLoop()

  loop.push({ x: 1, y: 0 })
  advance(40, 20)

  expect(paint.mock.lastCall?.[0].tilt.x).toBeGreaterThan(0)
})

it('draws fewer points when the device is slow', () => {
  const { advance, resize } = createLoop()

  advance(3000, 25)

  expect(resize).toHaveBeenLastCalledWith({ quality: 'high', scale: 0.8 })
})

it('leaves when the lightest picture stays too slow', () => {
  const { advance, isWaiting, leave } = createLoop('light')

  advance(60_000, 100)

  expect(leave).toHaveBeenCalledOnce()
  expect(isWaiting()).toBe(false)
})

it('stops, and forgets the pause of a hidden page', () => {
  const { advance, isWaiting, loop, resize } = createLoop()

  advance(1900, 100)
  loop.settle()
  advance(1900, 100)
  loop.stop()

  expect(resize).toHaveBeenCalledOnce()
  expect(isWaiting()).toBe(false)
})
