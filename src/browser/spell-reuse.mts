import { spellbookOrders } from './engine/battle-orders.mjs'
import { flagOf } from './engine/order-codes.mjs'
import { spellSchoolIndex } from './spell-schools.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { UsedSpell } from './spell-memory.types.mjs'
import type {
  ReuseStep,
  ShownSpell,
  SpellReuse,
  SpellbookPages,
} from './spell-reuse.types.mjs'

const STOP: ReuseStep = { kind: 'stop' }
const NEXT_PAGE = 1
const PREVIOUS_PAGE = -1

export function nextReuseStep(
  book: SpellbookPages,
  { id: spellId, school, page, combatSpells }: UsedSpell,
): ReuseStep {
  const spell = book.spells.find((entry) => entry.id === spellId)

  if (spell) {
    return spell.enabled ? { kind: 'cast', spell } : STOP
  }

  if (!book.inCombat && book.combatSpells !== combatSpells) {
    return { kind: 'context', combatSpells }
  }

  if (book.school !== school) {
    return { kind: 'school', school }
  }

  if (book.page !== page && page < book.pages) {
    const direction = book.page < page ? NEXT_PAGE : PREVIOUS_PAGE

    return { kind: 'page', direction }
  }

  return STOP
}

export function createSpellReuse(
  send: SendOrder,
  cast: (spell: ShownSpell) => void,
): SpellReuse {
  let wanted: UsedSpell | null = null
  let position = ''

  function isActive(): boolean {
    return wanted !== null
  }

  function begin(spell: UsedSpell): void {
    wanted = spell
    position = ''
  }

  function stop(): void {
    wanted = null
  }

  function follow(step: ReuseStep): void {
    switch (step.kind) {
      case 'cast':
        cast(step.spell)
        break
      case 'context':
        spellbookOrders.chooseContext(send, flagOf(step.combatSpells))
        break
      case 'school':
        spellbookOrders.chooseSchool(send, spellSchoolIndex(step.school))
        break
      case 'page':
        spellbookOrders.turnPage(send, step.direction)
        break
      case 'stop':
        stop()
    }
  }

  function advance(book: SpellbookPages): void {
    const next = JSON.stringify(book)

    if (!wanted || next === position) {
      return
    }

    position = next
    follow(nextReuseStep(book, wanted))
  }

  return { isActive, begin, stop, advance }
}
