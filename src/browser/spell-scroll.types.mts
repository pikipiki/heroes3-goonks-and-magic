export interface NativeSpell {
  readonly id: number
}

export type PagedSpell<Spell extends NativeSpell> = Spell & {
  readonly nativePage: number
}

export interface SpellBookPage<Spell extends NativeSpell> {
  readonly page?: number | null
  readonly pages?: number
  readonly school?: number
  readonly combatSpells?: boolean
  readonly inCombat?: boolean
  readonly scrollable?: boolean
  readonly spells?: readonly Spell[] | null
}

export type SpellBookScroll<Spell extends NativeSpell> =
  SpellBookPage<Spell> & { readonly spells: readonly PagedSpell<Spell>[] }

export interface PendingCast {
  readonly spell: { readonly nativePage: number }
  readonly run: () => void
}

type NonEmptySpells<Spell> = readonly [Spell, ...Spell[]]

type ScrollBook<Book, Spell extends NativeSpell> = Omit<Book, 'spells'> &
  SpellBookScroll<Spell>

export interface SpellScroll<Spell extends NativeSpell> {
  reset(): void
  accept<
    Book extends SpellBookPage<Spell> & {
      readonly spells: NonEmptySpells<Spell>
    },
  >(
    book: Book,
    identity: unknown,
  ): ScrollBook<Book, Spell> & {
    readonly spells: NonEmptySpells<PagedSpell<Spell>>
  }
  accept<Book extends SpellBookPage<Spell>>(
    book: Book,
    identity: unknown,
  ): ScrollBook<Book, Spell>
  choose(spell: PendingCast['spell'], run: PendingCast['run']): void
}

export type SpellScrollImplementation<Spell extends NativeSpell> = Omit<
  SpellScroll<Spell>,
  'accept'
> & {
  accept<Book extends SpellBookPage<Spell>>(
    book: Book,
    identity: unknown,
  ): ScrollBook<Book, Spell>
}
