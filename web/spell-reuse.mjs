import { spellbookOrders } from './engine/battle-orders.mjs'
import { flagOf } from './engine/order-codes.mjs'
import { spellSchoolIndex } from './spell-schools.mjs'
const STOP = { kind: 'stop' }
const NEXT_PAGE = 1
const PREVIOUS_PAGE = -1
export function nextReuseStep(
  book,
  { id: spellId, school, page, combatSpells },
) {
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
export function createSpellReuse(send, cast) {
  let wanted = null
  let position = ''
  function isActive() {
    return wanted !== null
  }
  function begin(spell) {
    wanted = spell
    position = ''
  }
  function stop() {
    wanted = null
  }
  function follow(step) {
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
  function advance(book) {
    const next = JSON.stringify(book)
    if (!wanted || next === position) {
      return
    }
    position = next
    follow(nextReuseStep(book, wanted))
  }
  return { isActive, begin, stop, advance }
}
