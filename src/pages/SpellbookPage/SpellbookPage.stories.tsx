import { expect, fn, screen } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { SpellbookPage } from './SpellbookPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { SpellbookServices } from '../../browser/spellbook.mjs'
import type { SpellbookScreenState } from '../../browser/spellbook-session.types.mjs'

const EARTH_INDEX = 2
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
  description: 'Blesses an allied troop.',
  enabled: false,
  nativePage: 0,
}
const BOAT = {
  id: 0,
  name: 'Summon Boat',
  cost: 8,
  level: 1,
  description: 'Summons a boat.',
  enabled: true,
  nativePage: 0,
}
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
  book: {
    ...COMBAT_BOOK.book,
    inCombat: false,
    combatSpells: false,
    spells: [BOAT],
  },
  selectedId: BOAT.id,
  combatSpells: false,
}
const READ_ONLY_BOOK: SpellbookScreenState = {
  ...ADVENTURE_BOOK,
  book: { ...ADVENTURE_BOOK.book, readOnly: true, spells: [] },
  selectedId: null,
}

function spellPicture(spellId: number): string {
  return `./web/h3-theme/spells/${spellId}.png`
}

function findNoPicture(): null {
  return null
}

function spellbookFixture(
  initial: SpellbookScreenState,
): SpellbookServices & { readonly state: StateStore<SpellbookScreenState> } {
  const state = createStateStore(initial)

  function chooseSpell(spellId: number): void {
    state.publish({ ...state.read(), selectedId: spellId })
  }

  function chooseSchool(schoolIndex: number): void {
    state.publish({ ...state.read(), schoolIndex })
  }

  function chooseContext(combatSpells: boolean): void {
    const current = state.read()
    const spells = combatSpells ? [ARROW, BLESS] : [BOAT]

    state.publish({
      ...current,
      book: { ...current.book, combatSpells, spells },
      combatSpells,
      selectedId: null,
    })
  }

  const services = {
    state,
    actions: {
      chooseSpell: fn(chooseSpell),
      chooseSchool: fn(chooseSchool),
      chooseContext: fn(chooseContext),
      castSpell: fn(),
      reuseSpell: fn(),
      close: fn(),
    },
    pictures: { icon: spellPicture, findNative: findNoPicture },
  } satisfies SpellbookServices

  return services
}

const COMBAT = spellbookFixture(COMBAT_BOOK)
const ADVENTURE = spellbookFixture(ADVENTURE_BOOK)
const READ_ONLY = spellbookFixture(READ_ONLY_BOOK)

function setupStory(): () => void {
  const language = localeSession.language

  localeSession.language = 'en'
  COMBAT.state.publish(COMBAT_BOOK)
  ADVENTURE.state.publish(ADVENTURE_BOOK)
  READ_ONLY.state.publish(READ_ONLY_BOOK)

  return () => {
    localeSession.language = language
  }
}

const meta = {
  title: 'Pages/Livre de sorts',
  component: SpellbookPage,
  args: { services: COMBAT },
  beforeEach: setupStory,
} satisfies Meta<typeof SpellbookPage>

export default meta

type Story = StoryObj<typeof meta>

const readCombat: Story['play'] = async ({ canvas, userEvent }) => {
  await expect(
    canvas.getByRole('heading', { name: /^Spellbook/u }),
  ).toBeVisible()
  await expect(canvas.getByRole('heading', { name: ARROW.name })).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: /^Bless/u }))

  await expect(
    canvas.getByRole('button', { name: /^Bless/u, pressed: true }),
  ).toHaveFocus()
  await expect(canvas.getByText('Not enough mana')).toBeVisible()
  await expect(
    canvas.getByRole('button', { name: /^Choose target/u }),
  ).toBeDisabled()
}

const filterAdventure: Story['play'] = async ({
  args: {
    services: {
      actions: { chooseSchool },
    },
  },
  canvas,
  userEvent,
}) => {
  await expect(
    canvas.getByRole('tab', { name: 'Adventure spells', selected: true }),
  ).toBeVisible()
  await userEvent.click(canvas.getByRole('tab', { name: 'Combat spells' }))
  await expect(
    canvas.getByRole('tab', { name: 'Combat spells', selected: true }),
  ).toBeVisible()
  await userEvent.click(canvas.getByRole('combobox', { name: 'Magic school' }))
  await userEvent.click(await screen.findByRole('option', { name: 'Earth' }))

  await expect(chooseSchool).toHaveBeenCalledWith(EARTH_INDEX)
}

const readInspection: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByText('Hero for hire spellbook · read only.'),
  ).toBeVisible()
  await expect(canvas.getByText('No spells in this category.')).toBeVisible()
  await expect(canvas.getByRole('button', { name: 'Close' })).toBeVisible()
  await expect(
    canvas.queryByRole('button', { name: 'Reuse last spell' }),
  ).not.toBeInTheDocument()
}

export const ManaInsuffisant: Story = { play: readCombat }

export const FiltresSurLaCarte: Story = {
  args: { services: ADVENTURE },
  play: filterAdventure,
}

export const LectureSeule: Story = {
  args: { services: READ_ONLY },
  play: readInspection,
}
