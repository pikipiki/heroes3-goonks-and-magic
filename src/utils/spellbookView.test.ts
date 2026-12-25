import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { spellbookView } from './spellbookView'
import type { SpellbookScreenState } from '../browser/spellbook-session.types.mjs'
import type {
  ShownSpell,
  SpellbookPages,
} from '../browser/spell-reuse.types.mjs'
import type { MessageKey } from '../i18n/messages'
import type { SpellbookView } from './spellbookView.types'

const ARROW: ShownSpell = {
  id: 15,
  name: 'Magic Arrow',
  cost: 5,
  level: 1,
  target: 'enemy',
  description: 'Deals {damage}.',
  enabled: true,
  nativePage: 0,
}

const BOOK: SpellbookPages = {
  readOnly: false,
  pages: 1,
  page: 0,
  school: -1,
  mana: 20,
  manaLimit: 40,
  inCombat: true,
  combatSpells: true,
  scrollable: true,
  spells: [ARROW],
}

const SCREEN: SpellbookScreenState = {
  book: BOOK,
  selectedId: ARROW.id,
  schoolIndex: 0,
  combatSpells: true,
  previous: null,
  reusing: false,
  versions: { list: 0, line: { spellId: null, version: 0 }, buttons: 0 },
}

const USED = {
  ...ARROW,
  hero: 7,
  mana: 20,
  school: -1,
  page: 0,
  combatSpells: true,
}

function translate(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

function describe(
  book: Partial<SpellbookPages> = {},
  session: Partial<SpellbookScreenState> = {},
): SpellbookView {
  return spellbookView(
    { ...SCREEN, ...session, book: { ...BOOK, ...book } },
    translate,
  )
}

function describeSpell(
  spell: Partial<ShownSpell>,
  book: Partial<SpellbookPages> = {},
): SpellbookView {
  return describe({ ...book, spells: [{ ...ARROW, ...spell }] })
}

it('describes the chosen spell and the mana of the hero', () => {
  expect(describe()).toEqual({
    mana: '20 / 40 mana',
    power: '',
    spells: [
      {
        id: 15,
        rowKey: '15',
        name: 'Magic Arrow',
        cost: '5 mana',
        enabled: true,
        selected: true,
      },
    ],
    detail: {
      id: 15,
      name: 'Magic Arrow',
      summary: 'Level 1 · 5 mana',
      target: { kind: 'enemy', symbol: '✦', label: 'Enemy' },
      description: 'Deals damage.',
      warning: '',
    },
    reuse: { hint: 'No spell used yet', spell: null },
    cast: { label: 'Choose target · 5 mana', disabled: false },
  })
})

it('shows an empty book', () => {
  expect(describe({ spells: [] }, { selectedId: null })).toMatchObject({
    spells: [],
    detail: null,
    cast: { label: 'Choose target', disabled: true },
  })
})

it('shows the power only when something changes it in combat', () => {
  const changed = { original: 3, effective: 5 }
  const equal = { original: 3, effective: 3 }

  expect(describe({ heroSpellPower: changed }).power).toBe('Power 3 → 5')
  expect(describe({ heroSpellPower: equal }).power).toBe('')
  expect(describe({ heroSpellPower: null }).power).toBe('')
  expect(describe({ heroSpellPower: changed, inCombat: false }).power).toBe('')
})

it('explains why a spell cannot be cast', () => {
  const refused = { enabled: false }

  expect(describeSpell({ enabled: false, cost: 50 }).detail?.warning).toBe(
    'Not enough mana',
  )
  expect(describeSpell(refused).detail?.warning).toBe('Spell unavailable now')
  expect(describeSpell(refused, { readOnly: true }).detail?.warning).toBe('')
  expect(describeSpell(refused).cast.disabled).toBe(true)
})

it('names the action of the main button', () => {
  const adventure = { inCombat: false, combatSpells: false }
  const consultation = { inCombat: false, combatSpells: true }

  expect(describeSpell({ target: 'none' }).cast.label).toBe(
    'Cast spell · 5 mana',
  )
  expect(describe(adventure).cast.label).toBe('Cast spell · 5 mana')
  expect(describe(consultation).cast.label).toBe('View spell · 5 mana')
})

it('leaves out a target that it does not know', () => {
  const { target: _target, ...adventureSpell } = ARROW

  expect(describe({ spells: [adventureSpell] }).detail?.target).toBeNull()
  expect(describeSpell({ target: 'obstacle' }).detail?.target).toBeNull()
})

it('offers the last spell when the hero can pay for it', () => {
  const offered = { id: 15, name: 'Magic Arrow', cost: '5 mana' }

  expect(describe({}, { previous: USED }).reuse).toEqual({
    hint: 'Magic Arrow',
    spell: offered,
  })
  expect(describe({ mana: 4 }, { previous: USED }).reuse.spell).toBeNull()
  expect(describe({}, { previous: USED, reusing: true }).reuse.spell).toBeNull()
})

it('renews the row of the pressed spell when the book changes', () => {
  const versions = {
    list: 0,
    line: { spellId: ARROW.id, version: 2 },
    buttons: 0,
  }

  expect(describe({}, { versions }).spells).toMatchObject([{ rowKey: '15-2' }])
})
