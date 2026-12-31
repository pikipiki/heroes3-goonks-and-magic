import type { QualityState } from '../contracts/maths.types.mjs'
import type { ReliefQuality } from '../contracts/relief.types.mjs'

const LOWEST_CREDIBLE_RATE = 5
const SLOW_RATE = 52
const VERY_SLOW_RATE = 28
const WANTED_RATE = 58
const SCALE_STEPS = { smallest: 0.5, largest: 0.85 }
const SMALLEST_SCALES: Readonly<Record<ReliefQuality, number>> = {
  high: 0.5,
  light: 0.3,
}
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

function smallerScale({ quality, scale }: QualityState, rate: number): number {
  const { smallest, largest } = SCALE_STEPS
  const step = Math.min(largest, Math.max(smallest, rate / WANTED_RATE))

  return Math.max(SMALLEST_SCALES[quality], scale * step)
}

function reduceQuality(
  state: QualityState,
  rate: number,
  firstSlowRate: number,
): QualityState {
  const { quality, settled } = state
  const reduced = { ...state, slowReadings: 0, firstSlowRate }
  const smallest = SMALLEST_SCALES[quality]

  if (!settled && state.scale > smallest) {
    const scale = smallerScale(state, rate)

    return { ...reduced, scale }
  }

  const isPlayable = rate >= VERY_SLOW_RATE
  const isCapped = isPlayable && isSteady(rate, firstSlowRate)

  if (!settled && isCapped) {
    return { ...reduced, scale: 1, settled: true }
  }

  if (quality === 'high') {
    return { ...START_QUALITY, quality: 'light' }
  }

  return { ...reduced, scale: smallest }
}

export function chooseQuality(state: QualityState, rate: number): QualityState {
  const isCredible = rate >= LOWEST_CREDIBLE_RATE

  if (!isCredible) {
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
