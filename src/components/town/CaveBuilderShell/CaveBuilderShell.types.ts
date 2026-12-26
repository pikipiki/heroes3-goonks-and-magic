import type { CaveBuilderOffersView } from '../../../browser/cave-builder-view.types.mjs'
import type { Choice } from '../../../browser/cave-builder-page.types.mjs'
import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

export interface CaveBuilderShellState {
  readonly status: string
  readonly canConfirm: boolean
  readonly intactView?: CaveBuilderOffersView
  readonly selectedIndex: number | undefined
}

export interface CaveBuilderShellProps {
  readonly state: StateSource<CaveBuilderShellState>
  readonly attachBody: (host: Element) => () => void
  readonly translateStatus: (status: string, language: Language) => string
  readonly onChoose: (choice: Choice, label: string) => void
  readonly onClose: () => void
  readonly onConfirm: () => void
}
