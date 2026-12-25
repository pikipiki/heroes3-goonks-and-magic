import type { ProgressionState } from './engine/progression-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'

export interface ProgressionScreenState {
  readonly dialog: ProgressionState
  readonly family: number | null
  readonly requested: number | null
  readonly confirming: boolean
  readonly query: string
}

export interface ProgressionActions {
  readonly choose: (index: number) => void
  readonly chooseFamily: (family: number) => void
  readonly confirm: () => void
  readonly cancel: () => void
}

export interface ProgressionSession {
  readonly state: StateSource<ProgressionScreenState>
  readonly actions: ProgressionActions
  readonly receive: (dialog: ProgressionState, query: string) => void
}
