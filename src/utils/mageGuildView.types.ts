import type {
  GuildPoint,
  GuildSpell,
} from '../browser/engine/mage-guild-schema.mjs'

export interface ShelfSpell {
  readonly id: number
  readonly name: string
  readonly description: string
  readonly picture: string
}

export type EmptyShelfReason = 'noSpells' | 'notBuilt' | 'unavailable'

export interface AllSpellsShelf {
  readonly kind: 'all'
  readonly place: GuildPoint
}

export interface EmptyShelf {
  readonly kind: 'empty'
  readonly reason: EmptyShelfReason
}

export interface SpellsShelf {
  readonly kind: 'spells'
  readonly spells: readonly ShelfSpell[]
  readonly selected: ShelfSpell
  readonly place: GuildSpell
  readonly canResearch: boolean
}

export type GuildShelf = AllSpellsShelf | EmptyShelf | SpellsShelf

export interface MageGuildView {
  readonly levels: readonly number[]
  readonly shelf: GuildShelf
}

export type SpellPicture = (spellId: number) => string
