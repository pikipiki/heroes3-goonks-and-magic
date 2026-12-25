import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setSpellOneClick } from '../../generated/web/battle-preferences.mjs'
import { createSpellbookSession } from '../../generated/web/spellbook-session.mjs'
import {
  ARMAGEDDON,
  ARROW,
  bookOf,
  BLESS,
  HERO_ID,
} from './spellbook-fixtures.mts'
import type { SpellbookState } from '../../src/browser/engine/spellbook-schema.mts'
import type { SpellbookSession } from '../../src/browser/spellbook-session.types.mjs'
import type { CastObservation } from '../../src/browser/spell-memory.types.mjs'

const CLOSE = 0
const CAST = 49
const TURN_PAGE = 50
const CHOOSE_SCHOOL = 51
const CHOOSE_CONTEXT = 70
const EARTH_INDEX = 2
const EARTH_SCHOOL = 2
const FULL_MANA = 20
const MANA_AFTER_ARROW = 15
const OTHER_HERO = 8
const ADVENTURE = { inCombat: false, combatSpells: false, scrollable: false }
const send = vi.fn()

interface OpenedSession extends SpellbookSession {
  readonly show: (extra?: Partial<SpellbookState>, hero?: number) => void
  readonly observe: (extra?: Partial<CastObservation>) => void
}

function openSession(): OpenedSession {
  const session = createSpellbookSession(send)

  function show(extra: Partial<SpellbookState> = {}, hero = HERO_ID): void {
    session.receive(bookOf(extra), hero)
  }

  function observe(extra: Partial<CastObservation> = {}): void {
    session.settle({
      hero: HERO_ID,
      mode: 'battle',
      mana: FULL_MANA,
      reopened: false,
      ...extra,
    })
  }

  return { ...session, show, observe }
}

async function answered(): Promise<void> {
  await Promise.resolve()
}

function castArrow({ show, actions, observe }: OpenedSession): void {
  show()
  actions.castSpell()
  observe({ mana: MANA_AFTER_ARROW })
  send.mockClear()
}

beforeEach(() => {
  setSpellOneClick(false)
})

afterEach(() => {
  setSpellOneClick(false)
  vi.clearAllMocks()
})

it('starts on the first usable spell, then on the first spell', () => {
  const { state, show } = openSession()

  show({ spells: [BLESS, ARROW] })

  expect(state.read().selectedId).toBe(ARROW.id)

  show({ spells: [BLESS] })

  expect(state.read().selectedId).toBe(BLESS.id)

  show({ spells: [] })

  expect(state.read().selectedId).toBeNull()
})

it('casts the chosen spell only once until the engine answers', () => {
  const { state, actions, show, observe } = openSession()

  show()
  actions.castSpell()
  actions.castSpell()

  expect(send).toHaveBeenCalledExactlyOnceWith(CAST, ARROW.id)

  observe({ reopened: true })
  actions.castSpell()

  expect(send).toHaveBeenCalledTimes(2)
  expect(state.read().previous).toBeNull()
})

it('never casts an unavailable spell or from a book for reading only', () => {
  const { actions, show } = openSession()

  show()
  actions.chooseSpell(BLESS.id)
  actions.castSpell()
  show({ readOnly: true })
  actions.chooseSpell(ARROW.id)
  actions.castSpell()

  expect(send).not.toHaveBeenCalled()
})

it('casts at the first press in combat when the player asked for it', () => {
  const { actions, show, state } = openSession()

  setSpellOneClick(true)
  show()
  actions.chooseSpell(ARMAGEDDON.id)

  expect(state.read().selectedId).toBe(ARMAGEDDON.id)
  expect(send).not.toHaveBeenCalled()

  actions.chooseSpell(ARROW.id)

  expect(send).toHaveBeenCalledExactlyOnceWith(CAST, ARROW.id)
})

it('selects without casting outside combat even with the one press option', () => {
  const { actions, show } = openSession()

  setSpellOneClick(true)
  show(ADVENTURE)
  actions.chooseSpell(ARROW.id)

  expect(send).not.toHaveBeenCalled()
})

it('sends the filters and shows them before the answer', () => {
  const { state, actions, show } = openSession()

  show(ADVENTURE)
  actions.chooseSpell(BLESS.id)
  actions.chooseSchool(EARTH_INDEX)
  actions.chooseContext(true)

  expect(send.mock.calls).toEqual([
    [CHOOSE_SCHOOL, EARTH_INDEX],
    [CHOOSE_CONTEXT, 1],
  ])
  expect(state.read()).toMatchObject({
    schoolIndex: EARTH_INDEX,
    combatSpells: true,
    versions: { list: 1 },
  })

  actions.chooseContext(false)

  expect(send).toHaveBeenLastCalledWith(CHOOSE_CONTEXT, 0)
})

it('renews the pressed row and the buttons with a new book only', () => {
  const { state, actions, show } = openSession()

  show()
  actions.chooseSpell(BLESS.id)

  const { line, buttons } = state.read().versions

  show()

  expect(state.read().versions).toMatchObject({ line, buttons: buttons + 1 })

  show({ mana: MANA_AFTER_ARROW })

  expect(state.read().versions).toMatchObject({
    line: { spellId: BLESS.id, version: line.version + 1 },
    buttons: buttons + 2,
  })
})

it('gathers the pages of the adventure book, then turns back to cast', async () => {
  const { state, actions, show } = openSession()

  show({ ...ADVENTURE, pages: 2, spells: [ARROW] })
  await answered()

  expect(send).toHaveBeenCalledExactlyOnceWith(TURN_PAGE, 1)

  show({ ...ADVENTURE, pages: 2, page: 1, spells: [BLESS] })
  await answered()

  expect(state.read().book.spells).toMatchObject([
    { id: ARROW.id },
    { id: BLESS.id },
  ])

  actions.chooseSpell(ARROW.id)
  actions.castSpell()

  expect(send).toHaveBeenLastCalledWith(TURN_PAGE, -1)

  show({ ...ADVENTURE, pages: 2, spells: [ARROW] })
  await answered()

  expect(send).toHaveBeenLastCalledWith(CAST, ARROW.id)
  expect(send).toHaveBeenCalledTimes(3)
})

it('remembers the last paid spell of each hero', () => {
  const session = openSession()
  const { state, show, observe } = session

  castArrow(session)
  show({}, OTHER_HERO)

  expect(state.read().previous).toBeNull()

  observe({ mana: 1 })
  show({ mana: MANA_AFTER_ARROW })

  expect(state.read().previous).toMatchObject({ id: ARROW.id })
})

it.each<[string, Partial<CastObservation>]>([
  ['the book opens again', { mode: 'spellbook', reopened: true }],
  ['another hero plays', { hero: OTHER_HERO, mana: 1 }],
  ['the player is back on the map', { mode: 'map' }],
])('forgets a canceled spell when %s', (_reason, observation) => {
  const { state, actions, show, observe } = openSession()

  show()
  actions.castSpell()
  observe({ mana: undefined })
  observe(observation)
  observe({ mana: 1 })
  show({ mana: 1 })

  expect(state.read().previous).toBeNull()
})

it('forgets the waiting spell when the player closes the book', () => {
  const { state, actions, show, observe } = openSession()

  show()
  actions.castSpell()
  actions.close()
  observe({ mana: 1 })
  show({ mana: 1 })

  expect(send).toHaveBeenLastCalledWith(CLOSE)
  expect(state.read().previous).toBeNull()
})

it('reuses at once a spell of the open page', () => {
  const session = openSession()

  castArrow(session)
  session.show({ mana: MANA_AFTER_ARROW })
  session.actions.reuseSpell()

  expect(send).toHaveBeenCalledExactlyOnceWith(CAST, ARROW.id)
})

it('does not reuse without a spell, without mana or for reading only', () => {
  const session = openSession()
  const { actions, show } = session

  show()
  actions.reuseSpell()

  expect(send).not.toHaveBeenCalled()

  castArrow(session)
  show({ mana: 1 })
  actions.reuseSpell()
  show({ readOnly: true })
  actions.reuseSpell()

  expect(send).not.toHaveBeenCalled()
})

async function rememberThirdPage(session: OpenedSession): Promise<void> {
  const { actions, show, observe } = session

  show({ ...ADVENTURE, scrollable: true, school: 0, page: 2, pages: 3 })
  await answered()
  actions.castSpell()
  observe({ mode: 'map', mana: MANA_AFTER_ARROW })
  session.forget()
  send.mockClear()
}

it('finds the spell again by its kind, its school and its page', async () => {
  const session = openSession()
  const { state, actions, show } = session
  const others = { spells: [BLESS], scrollable: true, inCombat: false }

  await rememberThirdPage(session)
  show({ ...others, combatSpells: true })
  await answered()
  actions.reuseSpell()

  expect(send).toHaveBeenLastCalledWith(CHOOSE_CONTEXT, 0)

  show({ ...others, combatSpells: true })
  await answered()

  expect(send).toHaveBeenCalledOnce()
  expect(state.read().reusing).toBe(true)

  show({ ...others, combatSpells: false })
  await answered()

  expect(send).toHaveBeenLastCalledWith(CHOOSE_SCHOOL, 1)

  show({ ...others, combatSpells: false, school: 0, pages: 4 })
  await answered()

  expect(send).toHaveBeenLastCalledWith(TURN_PAGE, 1)

  show({ ...others, combatSpells: false, school: 0, pages: 4, page: 3 })
  await answered()

  expect(send).toHaveBeenLastCalledWith(TURN_PAGE, -1)

  show({ ...others, combatSpells: false, school: 0, pages: 2, page: 1 })
  await answered()

  expect(send).toHaveBeenCalledTimes(4)
})

it('gives up when the spell to reuse is not available any more', () => {
  const session = openSession()
  const { state, actions, show } = session

  castArrow(session)
  show({ spells: [{ ...ARROW, enabled: false }] })
  actions.reuseSpell()
  show({ school: EARTH_SCHOOL, spells: [BLESS] })

  expect(state.read().reusing).toBe(false)
  expect(send).not.toHaveBeenCalled()
})
