import { spellbookOrders } from './engine/battle-orders.mjs'
export function createSpellScroll(command) {
  let key = null
  let current = {}
  let pages = new Map()
  let waiting = null
  let cast = null
  function move(target) {
    const page = current.page ?? 0
    const next = page + (target > page ? 1 : -1)
    waiting = next
    spellbookOrders.turnPage(command, next > page ? 1 : -1)
  }
  function advance() {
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
        spells: [...new Map(spells.map((spell) => [spell.id, spell])).values()],
      }
    },
    choose(spell, run) {
      cast = { spell, run }
      advance()
    },
  }
}
