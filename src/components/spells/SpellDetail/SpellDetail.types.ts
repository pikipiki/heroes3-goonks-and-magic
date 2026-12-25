import type { SpellPictures } from '../../../browser/spellbook.mjs'
import type { SpellDetailView } from '../../../utils/spellbookView.types'

export interface SpellDetailProps {
  readonly spell: SpellDetailView | null
  readonly emptyLabel: string
  readonly pictures: SpellPictures
}

export interface SpellHeadingProps {
  readonly spell: SpellDetailView
  readonly pictures: SpellPictures
}
