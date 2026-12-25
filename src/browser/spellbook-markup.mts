import { getLanguage } from './locale-state.mjs'
import { spellIconURL } from './spell-icons.mjs'
import { spellSchoolIds } from './spell-schools.mjs'
import type { SpellBookPage } from './spell-scroll.mjs'
import { escapeUI } from './ui/material-components.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

export interface BookSpell {
  readonly id: number
  readonly name?: string
  readonly description?: string
  readonly cost: number
  readonly level?: number
  readonly target?: string
  readonly enabled?: boolean
  readonly x?: number
  readonly y?: number
  readonly nativePage?: number
}

export interface HeroSpellBook extends SpellBookPage<BookSpell> {
  readonly mana?: number
  readonly manaLimit?: number
  readonly readOnly?: boolean
  readonly heroSpellPower?: {
    readonly original?: number
    readonly effective?: number
  }
}

export interface SpellbookView {
  readonly book: HeroSpellBook
  readonly spells: readonly BookSpell[]
  readonly active: BookSpell | undefined
  readonly previous: BookSpell | undefined
  readonly reusing: boolean
}

const targets: Readonly<
  Record<string, readonly [symbol: string, label: string]>
> = {
  ally: ['✧', 'Ally'],
  enemy: ['✦', 'Enemy'],
  location: ['▧', 'Battlefield tile'],
  creature: ['◇', 'Creature'],
  none: ['◎', 'No target to choose'],
}
const frenchSchools = ['Tous', 'Air', 'Terre', 'Feu', 'Eau']
const englishSchools = ['All', 'Air', 'Earth', 'Fire', 'Water']

const isFrench = () => getLanguage() === 'fr'

const iconMarkup = ({ id: spellId }: BookSpell) =>
  `<span class="spell-symbol" aria-hidden="true"><img class="spell-icon" decoding="sync" data-icon="${spellId}" src="${spellIconURL(spellId)}" alt=""></span>`

export const lacksMana = (
  { mana }: HeroSpellBook,
  spell: BookSpell | undefined,
) => Number(mana) < Number(spell?.cost)

function powerText({ inCombat, heroSpellPower: power }: HeroSpellBook) {
  if (
    inCombat !== true ||
    !power ||
    !Number.isFinite(power.original) ||
    !Number.isFinite(power.effective) ||
    power.original === power.effective
  )
    return ''

  return `${isFrench() ? 'Puissance' : 'Power'} ${power.original} → ${power.effective}`
}

function headerMarkup(book: HeroSpellBook) {
  const limit = Number.isFinite(book.manaLimit) ? ` / ${book.manaLimit}` : ''
  const power = powerText(book)

  return `<header>
    <h2>Spellbook <small>${book.mana ?? 0}${limit} mana</small>${power ? `<small class="spell-effective-power">${escapeUI(power)}</small>` : ''}</h2>
    <button data-close-book aria-label="Close spellbook">✕</button>
   </header>`
}

function reuseMarkup({ book, previous, reusing }: SpellbookView) {
  if (book.readOnly)
    return `<p class="spell-top-actions spell-inspection-note">${isFrench() ? 'Grimoire du héros à recruter · consultation uniquement.' : 'Hero for hire spellbook · read only.'}</p>`

  const usable = !lacksMana(book, previous) && !reusing ? previous : undefined
  const label = usable
    ? `<img class="last-spell-icon" decoding="sync" src="${spellIconURL(usable.id)}" alt=""><span><strong>${escapeUI(usable.name)}</strong><small>${usable.cost} mana</small></span>`
    : 'Reuse last spell'

  return `<div class="spell-top-actions">
    <button data-reuse ${usable ? '' : 'disabled'} ${reusing ? 'aria-busy="true"' : ''} title="${escapeUI(previous ? previous.name : 'No spell used yet')}">
     ${label}
    </button>
   </div>`
}

const contextsMarkup = ({ inCombat, combatSpells }: HeroSpellBook) =>
  inCombat === false
    ? verticalTabsMarkup({
        className: 'spell-contexts',
        label: 'Spell types',
        landscapeOnly: true,
        items: [
          {
            label: 'Adventure spells',
            attributes: 'data-spell-context="0"',
            selected: !combatSpells,
          },
          {
            label: 'Combat spells',
            attributes: 'data-spell-context="1"',
            selected: !!combatSpells,
          },
        ],
      })
    : ''

function schoolsMarkup({ school }: HeroSpellBook) {
  const labels = isFrench() ? frenchSchools : englishSchools
  const options = labels.map(
    (label, index) =>
      `<option value="${index}" ${spellSchoolIds[index] === school ? 'selected' : ''}>${label}</option>`,
  )

  return `<label class="spell-school-picker"><select data-school-select aria-label="${isFrench() ? 'École de magie' : 'Magic school'}">${options.join('')}</select></label>`
}

function listMarkup({ spells, active }: SpellbookView) {
  const rows = spells.map(
    (
      spell,
    ) => `<button class="spell-row${spell.enabled ? '' : ' is-unavailable'}" data-spell="${spell.id}" aria-pressed="${spell.id === active?.id}">
      ${iconMarkup(spell)}<strong>${escapeUI(spell.name)}</strong><small>${spell.cost} mana</small>
     </button>`,
  )

  return rows.join('') || '<p>No spells in this category.</p>'
}

function selectionMarkup({ book, active }: SpellbookView) {
  if (!active) return '<p>Select a spell to see its effects.</p>'

  const target = targets[String(active.target)]
  const warning = lacksMana(book, active)
    ? 'Not enough mana'
    : 'Spell unavailable now'

  return `<div class="spell-illumination">${iconMarkup(active)}<div><h3>${escapeUI(active.name)}</h3>
      <small>Level ${active.level} · ${active.cost} mana</small>
      ${target ? `<p class="spell-target" data-spell-target="${active.target}"><span aria-hidden="true">${target[0]}</span> ${target[1]}</p>` : ''}</div></div>
      <p>${escapeUI(active.description).replace(/[{}]/g, '')}</p>
      ${active.enabled || book.readOnly ? '' : `<p class="spell-warning">${warning}</p>`}`
}

function castLabel(book: HeroSpellBook, active: BookSpell | undefined) {
  if (book.inCombat === false)
    return book.combatSpells ? 'View spell' : 'Cast spell'

  return active?.target === 'none' ? 'Cast spell' : 'Choose target'
}

const footerMarkup = ({ book, active }: SpellbookView) =>
  book.readOnly
    ? ''
    : `<footer>
    <button class="spell-confirm primary" data-cast-spell ${active?.enabled ? '' : 'disabled'}>${castLabel(book, active)}${active ? ` · ${active.cost} mana` : ''}</button>
   </footer>`

export function spellbookMarkup(view: SpellbookView) {
  const { book } = view

  return `
   ${headerMarkup(book)}
   ${reuseMarkup(view)}
   <div class="spell-workspace">
   ${contextsMarkup(book)}
   ${schoolsMarkup(book)}
   <div class="spell-content">
    <div class="spell-list" aria-label="Spells">
     ${listMarkup(view)}
    </div>
    <article class="spell-selection" aria-live="polite">
     ${selectionMarkup(view)}
    </article>
   </div>

   </div>
   ${footerMarkup(view)}`
}
