import type { QualityState } from '../contracts/maths.types.mjs'

const LOWEST_CREDIBLE_RATE = 5
const SLOW_RATE = 52
const VERY_SLOW_RATE = 28
const SCALE_STEP = 0.8
const SMALLEST_SCALE = 0.5
const STEADY_DIFFERENCE = 0.06

export const START_QUALITY: QualityState = {
  quality: 'high',
  scale: 1,
  slowReadings: 0,
  firstSlowRate: undefined,
  settled: false,
}

function isSteady(rate: number, firstSlowRate: number): boolean {
  return Math.abs(rate / firstSlowRate - 1) < STEADY_DIFFERENCE
}

function reduceQuality(
  state: QualityState,
  rate: number,
  firstSlowRate: number,
): QualityState {
  const reduced = { ...state, slowReadings: 0, firstSlowRate }

  if (!state.settled && state.scale > SMALLEST_SCALE) {
    const scale = Math.max(SMALLEST_SCALE, state.scale * SCALE_STEP)

    return { ...reduced, scale }
  }

  const isPlayable = rate >= VERY_SLOW_RATE
  const isCapped = isPlayable && isSteady(rate, firstSlowRate)

  if (!state.settled && isCapped) {
    return { ...reduced, scale: 1, settled: true }
  }

  if (state.quality === 'high') {
    return { ...START_QUALITY, quality: 'light' }
  }

  return isPlayable ? reduced : { ...reduced, quality: 'stop' }
}

export function chooseQuality(state: QualityState, rate: number): QualityState {
  const isCredible = rate >= LOWEST_CREDIBLE_RATE

  if (state.quality === 'stop' || !isCredible) {
    return state
  }

  const slowRate = state.settled ? VERY_SLOW_RATE : SLOW_RATE

  if (rate >= slowRate) {
    return { ...state, slowReadings: 0 }
  }

  if (state.slowReadings < 1) {
    return { ...state, slowReadings: 1 }
  }

  return reduceQuality(state, rate, state.firstSlowRate ?? rate)
}
