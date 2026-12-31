import type { QualityState } from '../contracts/maths.types.mjs'
import type { ReliefQuality } from '../contracts/relief.types.mjs'

export interface KnownQuality {
  readonly start: (wanted: ReliefQuality) => QualityState
  readonly learn: (state: QualityState) => void
  readonly lighten: () => void
}
