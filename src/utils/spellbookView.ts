import { fillMessage } from './gameText'
import type { BookSpell } from '../browser/engine/spellbook-schema.mjs'
import type {
  RenewedRow,
  SpellbookScreenState,
} from '../browser/spellbook-session.mjs'
import type { SpellbookPages } from '../browser/spell-reuse.mjs'
import type { MessageKey } from '../i18n/messages'
import type { Wording } from './gameText.types'
import type {
  CastView,
  SpellbookView,
  SpellDetailView,
  SpellReuseView,
  SpellTargetView,
} from './spellbookView.types'

type Translate = Wording['translate']

interface TargetWords {
  readonly symbol: string
  readonly label: MessageKey
}

const NO_TARGET = 'none'
const HIGHLIGHT_MARKS = /[{}]/gu
const DETAIL_SEPARATOR = ' · '

const TARGETS: ReadonlyMap<string, TargetWords> = new Map<string, TargetWords>([
  ['ally', { symbol: '✧', label: 'spellbook.ally' }],
  ['enemy', { symbol: '✦', label: 'spellbook.enemy' }],
  ['location', { symbol: '▧', label: 'spellbook.location' }],
  ['creature', { symbol: '◇', label: 'spellbook.creature' }],
  [NO_TARGET, { symbol: '◎', label: 'spellbook.noTarget' }],
])

function manaText(amount: number | string, translate: Translate): string {
  return fillMessage(translate('spellbook.mana'), amount)
}

function powerText(
  { inCombat, heroSpellPower }: SpellbookPages,
  translate: Translate,
): string {
  if (!inCombat || !heroSpellPower) {
    return ''
  }

  const { original, effective } = heroSpellPower
  const change = `${original} → ${effective}`

  return original === effective
    ? ''
    : fillMessage(translate('spellbook.power'), change)
}

function targetOf(
  { target = '' }: BookSpell,
  translate: Translate,
): SpellTargetView | null {
  const words = TARGETS.get(target)

  return words
    ? { kind: target, symbol: words.symbol, label: translate(words.label) }
    : null
}

function warningOf(
  { mana, readOnly }: SpellbookPages,
  { cost, enabled }: BookSpell,
  translate: Translate,
): string {
  if (enabled || readOnly) {
    return ''
  }

  return translate(mana < cost ? 'spellbook.lowMana' : 'spellbook.unavailable')
}

function detailOf(
  book: SpellbookPages,
  spell: BookSpell,
  translate: Translate,
): SpellDetailView {
  const level = fillMessage(translate('spellbook.level'), spell.level)
  const cost = manaText(spell.cost, translate)

  return {
    id: spell.id,
    name: spell.name,
    summary: `${level}${DETAIL_SEPARATOR}${cost}`,
    target: targetOf(spell, translate),
    description: spell.description.replace(HIGHLIGHT_MARKS, ''),
    warning: warningOf(book, spell, translate),
  }
}

function reuseOf(
  { book, previous, reusing }: SpellbookScreenState,
  translate: Translate,
): SpellReuseView {
  if (!previous) {
    return { hint: translate('spellbook.noneUsed'), spell: null }
  }

  const { id: spellId, name, cost } = previous
  const usable = !reusing && book.mana >= cost

  return {
    hint: name,
    spell: usable
      ? { id: spellId, name, cost: manaText(cost, translate) }
      : null,
  }
}

function rowKeyOf(spellId: number, renewed: RenewedRow): string {
  return spellId === renewed.spellId
    ? `${spellId}-${renewed.version}`
    : `${spellId}`
}

function castAction(
  { inCombat, combatSpells }: SpellbookPages,
  spell: BookSpell | undefined,
): MessageKey {
  if (!inCombat) {
    return combatSpells ? 'spellbook.view' : 'spellbook.cast'
  }

  return spell?.target === NO_TARGET
    ? 'spellbook.cast'
    : 'spellbook.chooseTarget'
}

function castOf(
  book: SpellbookPages,
  spell: BookSpell | undefined,
  translate: Translate,
): CastView {
  const action = translate(castAction(book, spell))
  const cost = spell ? [manaText(spell.cost, translate)] : []

  return {
    label: [action, ...cost].join(DETAIL_SEPARATOR),
    disabled: !spell?.enabled,
  }
}

export function spellbookView(
  screen: SpellbookScreenState,
  translate: Translate,
): SpellbookView {
  const { book, selectedId, versions } = screen
  const selected = book.spells.find((spell) => spell.id === selectedId)

  return {
    mana: manaText(`${book.mana} / ${book.manaLimit}`, translate),
    power: powerText(book, translate),
    spells: book.spells.map((spell) => ({
      id: spell.id,
      rowKey: rowKeyOf(spell.id, versions.line),
      name: spell.name,
      cost: manaText(spell.cost, translate),
      enabled: spell.enabled,
      selected: spell.id === selectedId,
    })),
    detail: selected ? detailOf(book, selected, translate) : null,
    reuse: reuseOf(screen, translate),
    cast: castOf(book, selected, translate),
  }
}
