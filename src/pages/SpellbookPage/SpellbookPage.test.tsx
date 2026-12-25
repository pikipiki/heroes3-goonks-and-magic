import { act, fireEvent, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { SpellbookPage } from './SpellbookPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { SpellbookScreenState } from '../../browser/spellbook-session.types.mjs'

const ARROW = {
  id: 15,
  name: 'Magic Arrow',
  cost: 5,
  level: 1,
  target: 'enemy',
  description: 'Deals {damage}.',
  enabled: true,
  nativePage: 0,
}

const BLESS = {
  id: 41,
  name: 'Bless',
  cost: 50,
  level: 1,
  description: 'Helps',
  enabled: false,
  nativePage: 0,
}

const EARTH_INDEX = 2

const COMBAT_BOOK: SpellbookScreenState = {
  book: {
    readOnly: false,
    pages: 1,
    page: 0,
    school: -1,
    mana: 20,
    manaLimit: 40,
    inCombat: true,
    combatSpells: true,
    scrollable: true,
    spells: [ARROW, BLESS],
    heroSpellPower: { original: 3, effective: 5 },
  },
  selectedId: ARROW.id,
  schoolIndex: 0,
  combatSpells: true,
  previous: null,
  reusing: false,
  versions: { list: 0, line: { spellId: null, version: 0 }, buttons: 0 },
}

const ADVENTURE_BOOK: SpellbookScreenState = {
  ...COMBAT_BOOK,
  book: { ...COMBAT_BOOK.book, inCombat: false, combatSpells: false },
  combatSpells: false,
}

const actions = {
  chooseSpell: vi.fn(),
  castSpell: vi.fn(),
  reuseSpell: vi.fn(),
  chooseSchool: vi.fn(),
  chooseContext: vi.fn(),
  close: vi.fn(),
}

const findNative = vi.fn()

function iconOf(spellId: number): string {
  return `/${spellId}.png`
}

function show(
  session: SpellbookScreenState = COMBAT_BOOK,
): StateStore<SpellbookScreenState> {
  const state = createStateStore(session)
  const pictures = { icon: iconOf, findNative }

  render(<SpellbookPage services={{ state, actions, pictures }} />)

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
  findNative.mockReturnValue(null)
})

it('shows the spells of the hero and sends the choices', async () => {
  const user = userEvent.setup()

  show()

  expect(
    screen.getByRole('heading', { name: 'Spellbook 20 / 40 manaPower 3 → 5' }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('heading', { name: 'Magic Arrow' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Deals damage.')).toBeInTheDocument()
  expect(screen.getByRole('article')).toHaveTextContent('✦ Enemy')
  expect(
    screen.getByRole('button', { name: 'Reuse last spell' }),
  ).toBeDisabled()
  expect(screen.queryByRole('tab')).not.toBeInTheDocument()

  const bless = screen.getByRole('button', { name: /^Bless/u })

  await user.click(bless)

  expect(actions.chooseSpell).toHaveBeenCalledExactlyOnceWith(BLESS.id)
  expect(bless).toHaveFocus()

  await user.click(screen.getByRole('button', { name: /^Choose target/u }))
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(actions.castSpell).toHaveBeenCalledOnce()
  expect(actions.close).toHaveBeenCalledOnce()
})

it('explains why the chosen spell is refused', () => {
  show({ ...COMBAT_BOOK, selectedId: BLESS.id })

  expect(screen.getByText('Not enough mana')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Bless/u })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(screen.getByRole('button', { name: /^Choose target/u })).toBeDisabled()
})

it('filters the adventure book by kind and by school', async () => {
  const user = userEvent.setup()

  show(ADVENTURE_BOOK)
  await user.click(screen.getByRole('tab', { name: 'Combat spells' }))
  await user.click(screen.getByRole('tab', { name: 'Adventure spells' }))

  expect(actions.chooseContext.mock.calls).toEqual([[true], [false]])

  await user.click(screen.getByRole('combobox', { name: 'Magic school' }))
  await user.click(screen.getByRole('option', { name: 'Earth' }))

  expect(actions.chooseSchool).toHaveBeenCalledExactlyOnceWith(EARTH_INDEX)
})

it('marks the combat spells read from the adventure map', () => {
  show({ ...ADVENTURE_BOOK, combatSpells: true })

  expect(screen.getByRole('tab', { name: 'Combat spells' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  expect(screen.getByRole('tab', { name: 'Adventure spells' })).toHaveAttribute(
    'aria-selected',
    'false',
  )
})

it('offers the last spell again', async () => {
  const user = userEvent.setup()
  const previous = {
    ...ARROW,
    name: 'Haste',
    hero: 7,
    mana: 20,
    school: -1,
    page: 0,
    combatSpells: true,
  }
  const state = show({ ...COMBAT_BOOK, previous })

  await user.click(screen.getByRole('button', { name: /^Haste/u }))

  expect(actions.reuseSpell).toHaveBeenCalledOnce()

  act(() => {
    state.publish({ ...COMBAT_BOOK, previous, reusing: true })
  })

  expect(
    screen.getByRole('button', { name: 'Reuse last spell' }),
  ).toHaveAttribute('aria-busy', 'true')
})

it('shows an empty book of a hero for hire for reading only', () => {
  const book = { ...COMBAT_BOOK.book, readOnly: true, spells: [] }

  show({ ...COMBAT_BOOK, book, selectedId: null })

  expect(
    screen.getByText('Hero for hire spellbook · read only.'),
  ).toBeInTheDocument()
  expect(screen.getByText('No spells in this category.')).toBeInTheDocument()
  expect(
    screen.getByText('Select a spell to see its effects.'),
  ).toBeInTheDocument()
  expect(screen.getAllByRole('button')).toEqual([
    screen.getByRole('button', { name: 'Close' }),
  ])
})

it('replaces a missing icon with the picture of the game', () => {
  const draw = vi.fn()

  findNative.mockReturnValueOnce(draw)
  show({ ...COMBAT_BOOK, selectedId: null })

  const [arrow, bless] = screen.getAllByAltText('')

  if (!arrow || !bless) {
    throw new Error('Missing spell icon')
  }

  fireEvent.error(arrow)
  fireEvent.error(bless)

  expect(findNative.mock.calls).toEqual([[ARROW.id], [BLESS.id]])
  expect(draw).toHaveBeenCalledWith(expect.any(HTMLCanvasElement))
  expect(screen.queryAllByAltText('')).toHaveLength(0)
})
