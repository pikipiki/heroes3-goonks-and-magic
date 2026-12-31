import { START_QUALITY } from '../maths/quality-choice.mjs'
import type { QualityState } from '../contracts/maths.types.mjs'
import type { ReliefQuality } from '../contracts/relief.types.mjs'
import type { KnownQuality } from './known-quality.types.mjs'

export function createKnownQuality(): KnownQuality {
  let asked: ReliefQuality | undefined
  let known: QualityState = START_QUALITY

  function start(wanted: ReliefQuality): QualityState {
    if (asked !== wanted) {
      asked = wanted
      known = { ...START_QUALITY, quality: wanted }
    }

    return { ...known, slowReadings: 0 }
  }

  function learn(state: QualityState): void {
    known = state
  }

  function lighten(): void {
    if (known.quality === 'high') {
      known = { ...START_QUALITY, quality: 'light' }
    }
  }

  return { start, learn, lighten }
}

export const knownQuality = createKnownQuality()
