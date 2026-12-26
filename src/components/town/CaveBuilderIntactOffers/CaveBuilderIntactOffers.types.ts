import type { IntactOffersView } from '../../../browser/cave-builder-intact-view.types.mjs'
import type { Choice } from '../../../browser/cave-builder-page.types.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

export interface CaveBuilderIntactOffersProps {
  readonly view: IntactOffersView
  readonly selectedIndex: number | undefined
  readonly translateNative: (value: string, language: Language) => string
  readonly onChoose: (choice: Choice, label: string) => void
}
