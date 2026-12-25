import type { SpellReuseView } from '../../../utils/spellbookView.types'

export interface SpellReuseProps {
  readonly reuse: SpellReuseView
  readonly label: string
  readonly busy: boolean
  readonly pictureOf: (spellId: number) => string
  readonly onReuse: () => void
}
