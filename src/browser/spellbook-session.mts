import { spellOneClick } from './battle-preferences.mjs'
import { spellbookOrders } from './engine/battle-orders.mjs'
import { windowOrders } from './engine/game-orders.mjs'
import { flagOf } from './engine/order-codes.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { createSpellMemory } from './spell-memory.mjs'
import { createSpellReuse } from './spell-reuse.mjs'
import { shownSchoolIndex } from './spell-schools.mjs'
import { createSpellScroll } from './spell-scroll.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { BookSpell, SpellbookState } from './engine/spellbook-schema.mjs'
import type { StateSource, StateStore } from './engine/state-store.mjs'
import type { HeroIdentity, SpellMemory, UsedSpell } from './spell-memory.mjs'
import type { ShownSpell, SpellbookPages, SpellReuse } from './spell-reuse.mjs'

export interface RenewedRow {
  readonly spellId: number | null
  readonly version: number
}

export interface ShownVersions {
  readonly list: number
  readonly line: RenewedRow
  readonly buttons: number
}

export interface SpellbookScreenState {
  readonly book: SpellbookPages
  readonly selectedId: number | null
  readonly schoolIndex: number
  readonly combatSpells: boolean
  readonly previous: UsedSpell | null
  readonly reusing: boolean
  readonly versions: ShownVersions
}

export interface SpellbookActions {
  readonly chooseSpell: (spellId: number) => void
  readonly castSpell: () => void
  readonly reuseSpell: () => void
  readonly chooseSchool: (schoolIndex: number) => void
  readonly chooseContext: (combatSpells: boolean) => void
  readonly close: () => void
}

export interface SpellbookSession {
  readonly state: StateSource<SpellbookScreenState>
  readonly actions: SpellbookActions
  readonly settle: SpellMemory['settle']
  readonly receive: (book: SpellbookState, hero: HeroIdentity) => void
  readonly forget: () => void
}

export interface SpellbookFrame {
  readonly mode?: string
  readonly heroId?: number | null
  readonly heroName?: string | null
  readonly heroMana?: number
  readonly spellbook?: unknown
}

const NO_BOOK: SpellbookPages = {
  readOnly: false,
  pages: 1,
  page: 0,
  school: -1,
  mana: 0,
  manaLimit: 0,
  inCombat: false,
  combatSpells: false,
  scrollable: false,
  spells: [],
}

const FIRST_VIEW: SpellbookScreenState = {
  book: NO_BOOK,
  selectedId: null,
  schoolIndex: 0,
  combatSpells: false,
  previous: null,
  reusing: false,
  versions: { list: 0, line: { spellId: null, version: 0 }, buttons: 0 },
}

interface OpenBook {
  book: SpellbookPages
  hero: HeroIdentity
  selectedId: number | null
  pressedId: number | null
  signature: string
}

interface SpellbookControls {
  readonly opened: OpenBook
  readonly send: SendOrder
  readonly memory: SpellMemory
  readonly reuse: SpellReuse
  readonly cast: (spell: ShownSpell) => void
  readonly present: () => void
  readonly state: StateStore<SpellbookScreenState>
}

function shownSpell(
  { spells }: SpellbookPages,
  spellId: number | null,
): ShownSpell | undefined {
  return spells.find((spell) => spell.id === spellId)
}

function startingSpell({ spells }: SpellbookPages): number | null {
  return (spells.find((spell) => spell.enabled) ?? spells[0])?.id ?? null
}

function createActions({
  opened,
  send,
  memory,
  reuse,
  cast,
  present,
  state,
}: SpellbookControls): SpellbookActions {
  function chooseSpell(spellId: number): void {
    const { book } = opened
    const spell = shownSpell(book, spellId)

    opened.selectedId = spellId
    opened.pressedId = spellId

    if (spell?.enabled && book.inCombat && !book.readOnly && spellOneClick()) {
      cast(spell)
    } else {
      opened.signature = ''
      present()
    }
  }

  function castSpell(): void {
    const spell = shownSpell(opened.book, opened.selectedId)

    if (spell?.enabled) {
      cast(spell)
    }
  }

  function reuseSpell(): void {
    const { book, hero } = opened
    const previous = memory.previousOf(hero)

    if (book.readOnly || !previous || book.mana < previous.cost) {
      return
    }

    reuse.begin(previous)
    opened.signature = ''
    reuse.advance(book)
  }

  function chooseSchool(schoolIndex: number): void {
    opened.selectedId = null

    const current = state.read()
    const { versions } = current

    state.publish({
      ...current,
      schoolIndex,
      versions: { ...versions, list: versions.list + 1 },
    })
    spellbookOrders.chooseSchool(send, schoolIndex)
  }

  function chooseContext(combatSpells: boolean): void {
    reuse.stop()
    opened.selectedId = null
    state.publish({ ...state.read(), combatSpells })
    spellbookOrders.chooseContext(send, flagOf(combatSpells))
  }

  function close(): void {
    reuse.stop()
    memory.forget()
    windowOrders.cancel(send)
  }

  return {
    chooseSpell,
    castSpell,
    reuseSpell,
    chooseSchool,
    chooseContext,
    close,
  }
}

function renewedVersions(
  current: SpellbookScreenState,
  book: SpellbookPages,
  pressedId: number | null,
): ShownVersions {
  const { list, line, buttons } = current.versions
  const isSameBook = JSON.stringify(book) === JSON.stringify(current.book)

  return {
    list,
    line: isSameBook ? line : { spellId: pressedId, version: line.version + 1 },
    buttons: buttons + 1,
  }
}

export function createSpellbookSession(send: SendOrder): SpellbookSession {
  const state = createStateStore(FIRST_VIEW)
  const scroll = createSpellScroll<BookSpell>(send)
  const memory = createSpellMemory()
  const reuse = createSpellReuse(send, cast)

  const opened: OpenBook = {
    book: NO_BOOK,
    hero: '',
    selectedId: null,
    pressedId: null,
    signature: '',
  }

  function cast(spell: ShownSpell): void {
    const { book, hero } = opened

    if (memory.isWaiting() || book.readOnly) {
      return
    }

    const { mana, school, combatSpells } = book

    reuse.stop()
    memory.begin({
      ...spell,
      hero,
      mana,
      school,
      page: spell.nativePage,
      combatSpells,
    })
    scroll.choose(spell, () => spellbookOrders.selectSpell(send, spell.id))
  }

  function present(): void {
    const { book, hero, selectedId, pressedId } = opened
    const selected = shownSpell(book, selectedId)
    const current = state.read()

    opened.selectedId = selected?.id ?? startingSpell(book)
    state.publish({
      book,
      selectedId: opened.selectedId,
      schoolIndex: shownSchoolIndex(book.school),
      combatSpells: book.combatSpells,
      previous: memory.previousOf(hero),
      reusing: reuse.isActive(),
      versions: renewedVersions(current, book, pressedId),
    })
  }

  function receive(received: SpellbookState, hero: HeroIdentity): void {
    const book = scroll.accept(received, hero)
    const previous = memory.previousOf(hero)
    const signature = JSON.stringify([book, previous, reuse.isActive()])

    opened.book = book
    opened.hero = hero

    if (signature === opened.signature) {
      return
    }

    opened.signature = signature
    present()
    queueMicrotask(() => reuse.advance(opened.book))
  }

  function forget(): void {
    reuse.stop()
    scroll.reset()
    opened.selectedId = null
    opened.signature = ''
  }

  const controls = {
    opened,
    send,
    memory,
    reuse,
    cast,
    present,
    state,
  }

  return {
    state,
    actions: createActions(controls),
    settle: memory.settle,
    receive,
    forget,
  }
}
