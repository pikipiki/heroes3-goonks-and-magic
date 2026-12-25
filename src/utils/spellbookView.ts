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

  const summary = `${level}${DETAIL_SEPARATOR}${cost}`
  const description = spell.description.replace(HIGHLIGHT_MARKS, '')
  const warning = warningOf(book, spell, translate)

  const shownTarget = targetOf(spell, translate)

  return {
    id: spell.id,
    name: spell.name,
    summary,
    target: shownTarget,
    description,
    warning,
  }
}

function reuseOf(
  { book, previous, reusing }: SpellbookScreenState,
  translate: Translate,
): SpellReuseView {
  if (!previous) {
    const hint = translate('spellbook.noneUsed')

    return { hint, spell: null }
  }

  const { id: spellId, name, cost } = previous
  const usable = !reusing && book.mana >= cost

  const shownSpell = usable
    ? { id: spellId, name, cost: manaText(cost, translate) }
    : null

  return {
    hint: name,
    spell: shownSpell,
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

  const disabled = !spell?.enabled

  const shownLabel = [action, ...cost].join(DETAIL_SEPARATOR)

  return {
    label: shownLabel,
    disabled,
  }
}

export function spellbookView(
  screen: SpellbookScreenState,
  translate: Translate,
): SpellbookView {
  const { book, selectedId, versions } = screen
  const selected = book.spells.find((spell) => spell.id === selectedId)

  const power = powerText(book, translate)
  const spells = book.spells.map((spell) => ({
    id: spell.id,
    rowKey: rowKeyOf(spell.id, versions.line),
    name: spell.name,
    cost: manaText(spell.cost, translate),
    enabled: spell.enabled,
    selected: spell.id === selectedId,
  }))
  const detail = selected ? detailOf(book, selected, translate) : null
  const reuse = reuseOf(screen, translate)
  const cast = castOf(book, selected, translate)

  const shownMana = manaText(`${book.mana} / ${book.manaLimit}`, translate)

  return {
    mana: shownMana,
    power,
    spells,
    detail,
    reuse,
    cast,
  }
}
