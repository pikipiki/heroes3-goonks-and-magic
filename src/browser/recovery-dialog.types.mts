import type { StateSource } from './engine/state-store.types.mjs'
import type { RecoveryInfo } from './recovery-progress.mjs'

export interface SessionRecoveryServices {
  readonly state: StateSource<RecoveryInfo>
  readonly titleId: string
  readonly dismiss: () => void
}

export interface RecoveryDialog {
  readonly paint: (recovery: RecoveryInfo) => void
  readonly dispose: () => void
}
