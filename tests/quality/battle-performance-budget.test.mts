import { expect, it } from 'vitest'
import {
  battleBudget,
  frameStatistics,
} from '../../work/browser-tests/battle-performance-budget.mjs'

it('summarises frame intervals against the battle budget', (): void => {
  const frames = [...Array<number>(18).fill(16), 60, 140]

  expect(frameStatistics(frames)).toEqual({
    frameCount: 20,
    slowFrames: 2,
    slowFrameRatio: 0.1,
    longFrames: 1,
    p50: 16,
    p95: 140,
    max: 140,
  })
  expect(battleBudget.longFrames).toBeGreaterThan(0)
})

it('reports an empty recording as zero', (): void => {
  expect(frameStatistics([])).toEqual({
    frameCount: 0,
    slowFrames: 0,
    slowFrameRatio: 0,
    longFrames: 0,
    p50: 0,
    p95: 0,
    max: 0,
  })
})
