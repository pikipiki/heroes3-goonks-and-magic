import type { BookSpell, SpellbookState } from './engine/spellbook-schema.mjs'
import type { UsedSpell } from './spell-memory.types.mjs'
import type { PagedSpell } from './spell-scroll.mjs'

export type ShownSpell = PagedSpell<BookSpell>

export interface SpellbookPages extends Omit<SpellbookState, 'spells'> {
  readonly spells: readonly ShownSpell[]
}

export type ReuseStep =
  | { readonly kind: 'cast'; readonly spell: ShownSpell }
  | { readonly kind: 'context'; readonly combatSpells: boolean }
  | { readonly kind: 'page'; readonly direction: number }
  | { readonly kind: 'school'; readonly school: number }
  | { readonly kind: 'stop' }

export interface SpellReuse {
  readonly isActive: () => boolean
  readonly begin: (spell: UsedSpell) => void
  readonly stop: () => void
  readonly advance: (book: SpellbookPages) => void
}
