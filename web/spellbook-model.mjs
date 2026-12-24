import { spellbookOrders } from './engine/battle-orders.mjs'
import { spellOneClick } from './battle-preferences.mjs'
import { required } from './required-value.mjs'
import { spellSchoolIndex } from './spell-schools.mjs'
import { lacksMana, spellbookMarkup } from './spellbook-markup.mjs'
import { renderMarkup } from './ui/material-components.mjs'
export const heroOf = ({ state }) => state.heroId ?? state.heroName ?? 'current'
export const findSpell = ({ book }, spellId) =>
  book.spells?.find((spell) => spell.id === spellId)
export function choose(model, spell) {
  const { book, command, scrollBook } = model
  if (model.pending || book.readOnly) return
  const page = spell.nativePage ?? book.page
  model.pending = {
    ...spell,
    hero: heroOf(model),
    mana: book.mana,
    school: book.school,
    page,
    combatSpells: book.combatSpells,
  }
  model.reusing = null
  scrollBook.choose({ ...spell, nativePage: Number(page) }, () =>
    spellbookOrders.selectSpell(command, spell.id),
  )
}
const scrollList = ({ panel }, top) => {
  required(panel.querySelector('.spell-list'), 'spell list').scrollTop = top
}
export function render(model) {
  const { panel, book, used } = model
  panel.dataset.browsing = String(book.inCombat === false)
  panel.dataset.scrolling = String(book.inCombat === true)
  panel.dataset.readOnly = String(!!book.readOnly)
  panel.dataset.spellPalette = String(
    Math.max(0, spellSchoolIndex(book.school)),
  )
  const scroll = panel.querySelector('.spell-list')?.scrollTop || 0
  const previous = used.get(heroOf(model))
  const spells = book.spells || []
  if (!findSpell(model, model.selected))
    model.selected = (spells.find((spell) => spell.enabled) || spells[0])?.id
  panel.dataset.hasReuse = String(!book.readOnly && !!previous)
  renderMarkup(
    panel,
    spellbookMarkup({
      book,
      spells,
      active: findSpell(model, model.selected),
      previous,
      reusing: !!model.reusing,
    }),
  )
  scrollList(model, scroll)
}
export function leaveCategory(model) {
  model.selected = null
  scrollList(model, 0)
}
export function advanceReuse(model) {
  const { book, command, reusing } = model
  if (!reusing) return
  const position = JSON.stringify(book)
  if (position === model.navigation) return
  model.navigation = position
  const spell = findSpell(model, reusing.id)
  if (spell) {
    if (spell.enabled) choose(model, spell)
    else model.reusing = null
    return
  }
  const { school, combatSpells } = reusing
  if (
    book.inCombat === false &&
    typeof combatSpells === 'boolean' &&
    book.combatSpells !== combatSpells
  ) {
    spellbookOrders.chooseContext(command, combatSpells ? 1 : 0)
    return
  }
  if (book.school !== school) {
    spellbookOrders.chooseSchool(command, spellSchoolIndex(school))
    return
  }
  const page = Number(reusing.page)
  if (book.page !== reusing.page && page < Number(book.pages)) {
    spellbookOrders.turnPage(command, Number(book.page) < page ? 1 : -1)
    return
  }
  model.reusing = null
}
export function selectSpell(model, spellId) {
  const { book, panel } = model
  const spell = findSpell(model, spellId)
  if (!spell) return
  model.selected = spell.id
  if (
    book.inCombat === true &&
    spellOneClick() &&
    !book.readOnly &&
    spell.enabled
  ) {
    choose(model, spell)
    return
  }
  model.signature = ''
  render(model)
  panel
    .querySelector(`[data-spell="${spell.id}"]`)
    ?.focus({ preventScroll: true })
}
export function reuseSpell(model) {
  const { book, used } = model
  const previous = used.get(heroOf(model))
  if (book.readOnly || !previous || lacksMana(book, previous)) return
  model.reusing = { ...previous }
  model.navigation = null
  model.signature = ''
  advanceReuse(model)
}
export function settlePending(model, next, wasBook) {
  const { pending, used } = model
  if (!pending) return
  const mana = next.spellbook?.mana ?? next.heroMana
  const sameHero = heroOf(model) === pending.hero
  if (
    sameHero &&
    mana !== undefined &&
    Number.isFinite(mana) &&
    mana < Number(pending.mana)
  ) {
    used.set(pending.hero, { ...pending })
    model.pending = null
    model.signature = ''
    return
  }
  const reopened = next.mode === 'spellbook' && !wasBook
  if (
    !sameHero ||
    reopened ||
    (next.mode !== 'spellbook' && next.mode !== 'battle')
  )
    model.pending = null
}
