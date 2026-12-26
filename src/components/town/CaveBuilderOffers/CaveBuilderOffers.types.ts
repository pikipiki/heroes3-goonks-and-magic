import type { CaveBuilderOffersView } from '../../../browser/cave-builder-view.types.mjs'
import type { Choice } from '../../../browser/cave-builder-page.types.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

export interface CaveBuilderOffersProps {
  readonly view: CaveBuilderOffersView
  readonly selectedIndex: number | undefined
  readonly translateNative: (value: string, language: Language) => string
  readonly onChoose: (choice: Choice, label: string) => void
}
