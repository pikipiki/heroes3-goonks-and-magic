import type { SpellbookServices } from '../../../browser/spellbook.mjs'
import type {
  SpellbookActions,
  SpellbookScreenState,
} from '../../../browser/spellbook-session.types.mjs'
import type { SpellbookView } from '../../../utils/spellbookView.types'

export type SpellbookContainerProps = SpellbookServices

export interface SpellFiltersProps {
  readonly screen: SpellbookScreenState
  readonly actions: SpellbookActions
}

export interface SpellbookHeaderProps {
  readonly view: SpellbookView
  readonly onClose: () => void
}
