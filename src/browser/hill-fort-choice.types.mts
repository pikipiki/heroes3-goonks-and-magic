import type {
  FortOperation,
  HillFortState,
} from './engine/hill-fort-schema.mjs'

export interface FortChoice {
  readonly selected: readonly number[]
  readonly confirming: boolean
  readonly pending: number | null
  readonly outcome: FortOperation | null
}

export interface FortSession extends FortChoice {
  readonly fort: HillFortState
}
