import type { ReactNode } from 'react'
import type { ShelfSpell } from '../../../utils/mageGuildView.types'

export interface SpellArchiveProps {
  readonly spells: readonly ShelfSpell[]
  readonly selected: ShelfSpell
  readonly action: ReactNode
  readonly onChoose: (spellId: number) => void
}
