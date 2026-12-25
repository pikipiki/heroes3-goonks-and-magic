import { spellbookOrders } from './engine/battle-orders.mjs'
import type { NativeCommand } from './battle-state.mjs'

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

interface PendingCast {
  readonly spell: { readonly nativePage: number }
  readonly run: () => void
}

export interface SpellScroll<Spell extends NativeSpell> {
  reset(): void
  accept<Book extends SpellBookPage<Spell>>(
    book: Book,
    identity: unknown,
  ): Book & SpellBookScroll<Spell>
  choose(spell: PendingCast['spell'], run: PendingCast['run']): void
}

export function createSpellScroll<Spell extends NativeSpell>(
  command: NativeCommand,
): SpellScroll<Spell> {
  let key: string | null = null
  let current: SpellBookPage<Spell> = {}
  let pages = new Map<number, readonly PagedSpell<Spell>[]>()
  let waiting: number | null = null
  let cast: PendingCast | null = null

  function move(target: number): void {
    const page = current.page ?? 0
    const next = page + (target > page ? 1 : -1)
    waiting = next
    spellbookOrders.turnPage(command, next > page ? 1 : -1)
  }

  function advance(): void {
    if (waiting !== null) return

    if (cast) {
      const { spell, run } = cast
      if ((current.page ?? 0) === spell.nativePage) {
        cast = null
        run()
      } else move(spell.nativePage)

      return
    }

    const pageCount = Number(current.pages)
    if (current.inCombat !== false || current.scrollable || pageCount <= 1)
      return

    for (let page = 0; page < pageCount; page++)
      if (!pages.has(page)) {
        move(page)
        break
      }
  }

  return {
    reset() {
      key = null
      current = {}
      pages = new Map()
      waiting = null
      cast = null
    },
    accept(book, identity) {
      const nextKey = JSON.stringify([identity, book.school, book.combatSpells])
      if (key !== nextKey) {
        this.reset()
        key = nextKey
      }

      current = book
      const page = book.page ?? 0
      if (page === waiting) waiting = null

      pages.set(
        page,
        (book.spells || []).map((spell) => ({ ...spell, nativePage: page })),
      )
      const spells = [...pages]
        .sort(([firstPage], [secondPage]) => firstPage - secondPage)
        .flatMap(([, items]) => items)
      queueMicrotask(advance)

      return {
        ...book,
        spells: [
          ...new Map(
            spells.map((spell): [number, PagedSpell<Spell>] => [
              spell.id,
              spell,
            ]),
          ).values(),
        ],
      }
    },
    choose(spell, run) {
      cast = { spell, run }
      advance()
    },
  }
}
