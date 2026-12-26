import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

export interface CaveBuilderShellState {
  readonly status: string
  readonly canConfirm: boolean
}

export interface CaveBuilderShellProps {
  readonly state: StateSource<CaveBuilderShellState>
  readonly attachBody: (host: Element) => () => void
  readonly translateStatus: (status: string, language: Language) => string
  readonly onClose: () => void
  readonly onConfirm: () => void
}
