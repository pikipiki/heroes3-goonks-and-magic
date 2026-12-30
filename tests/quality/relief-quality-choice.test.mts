import { expect, it } from 'vitest'

import {
  chooseQuality,
  START_QUALITY,
} from '../../generated/web/relief/maths/quality-choice.mjs'

import type { QualityState } from '../../src/browser/relief/contracts/maths.types.mts'

const START: QualityState = { ...START_QUALITY, quality: 'high' }
const nextQuality: (state: QualityState, rate: number) => QualityState =
  chooseQuality

function after(
  rates: readonly number[],
  start: QualityState = START,
): QualityState {
  let state = start

  for (const rate of rates) {
    state = nextQuality(state, rate)
  }

  return state
}

const HIGH_AT_LEAST: QualityState = {
  quality: 'high',
  scale: 0.5,
  slowReadings: 0,
  firstSlowRate: 40,
  settled: false,
}
const LIGHT_AT_LEAST: QualityState = { ...HIGH_AT_LEAST, quality: 'light' }

it('starts in high quality at full scale', () => {
  expect(START_QUALITY).toEqual({
    quality: 'high',
    scale: 1,
    slowReadings: 0,
    firstSlowRate: undefined,
    settled: false,
  })
})

it('keeps the quality while the game is fast', () => {
  expect(after([60, 52, 120])).toEqual(START_QUALITY)
})

it('waits for two slow readings in a row', () => {
  expect(after([51]).slowReadings).toBe(1)
  expect(after([51, 60, 51]).scale).toBe(1)
  expect(after([51, 60]).slowReadings).toBe(0)
})

it('lowers the scale step by step down to half', () => {
  expect(after([40, 40])).toEqual({
    quality: 'high',
    scale: 0.8,
    slowReadings: 0,
    firstSlowRate: 40,
    settled: false,
  })
  expect(after([40, 40, 42, 42]).scale).toBeCloseTo(0.64, 9)
  expect(after([40, 40, 42, 42, 44, 44]).scale).toBeCloseTo(0.512, 9)
  expect(after([40, 40, 42, 42, 44, 44, 45, 45]).scale).toBe(0.5)
})

it('goes back to full scale when a smaller picture changes nothing', () => {
  expect(after([41, 41], HIGH_AT_LEAST)).toEqual({
    quality: 'high',
    scale: 1,
    slowReadings: 0,
    firstSlowRate: 40,
    settled: true,
  })
})

it('moves to light quality when high stays slow at half scale', () => {
  expect(after([47, 47], HIGH_AT_LEAST)).toEqual({
    quality: 'light',
    scale: 1,
    slowReadings: 0,
    firstSlowRate: undefined,
    settled: false,
  })
})

it('keeps light quality at half scale when it is slow but playable', () => {
  expect(after([28, 28], LIGHT_AT_LEAST)).toEqual(LIGHT_AT_LEAST)
})

it('stops the relief when light quality is too slow at half scale', () => {
  expect(after([27, 27], LIGHT_AT_LEAST).quality).toBe('stop')
  expect(
    after([20, 20], { ...LIGHT_AT_LEAST, firstSlowRate: 20 }).quality,
  ).toBe('stop')
})

it('leaves a settled quality alone while it is playable', () => {
  const settled = after([41, 41], HIGH_AT_LEAST)

  expect(after([30, 28, 40], settled)).toEqual(settled)
})

it('leaves a settled quality when the game becomes too slow', () => {
  const settled = after([41, 41], HIGH_AT_LEAST)
  const light = after([20, 20], settled)

  expect(light).toEqual({
    quality: 'light',
    scale: 1,
    slowReadings: 0,
    firstSlowRate: undefined,
    settled: false,
  })
  expect(after([20, 20], { ...settled, quality: 'light' }).quality).toBe('stop')
})

it('never starts again by itself after a stop', () => {
  const stopped = after([27, 27], LIGHT_AT_LEAST)

  expect(after([60, 20, 20], stopped)).toEqual(stopped)
})

it.each([0, 4.9, NaN])('ignores the rate %s of a sleeping page', (rate) => {
  expect(after([rate, rate, rate])).toEqual(START_QUALITY)
})
