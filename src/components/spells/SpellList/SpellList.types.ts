import type { SpellPictures } from '../../../browser/spellbook.mjs'
import type { SpellRowView } from '../../../utils/spellbookView.types'

export interface SpellListProps {
  readonly label: string
  readonly emptyLabel: string
  readonly spells: readonly SpellRowView[]
  readonly pictures: SpellPictures
  readonly onChoose: (spellId: number) => void
}
