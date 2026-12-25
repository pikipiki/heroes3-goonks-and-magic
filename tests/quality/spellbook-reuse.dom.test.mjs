import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  chooseOption,
  editUnrelatedField,
  materialField,
} from './mobile-user-fixtures.mjs'
import { bookState, mountSpellbook, spells } from './spellbook-fixtures.mjs'

const scroll = vi.hoisted(() => ({
  choose: vi.fn((spell, run) => run()),
  accept: vi.fn((book) => book),
  reset: vi.fn(),
}))

vi.mock('../../web/spell-scroll.mjs', () => ({
  createSpellScroll: () => scroll,
}))
vi.mock('../../web/spell-icons.mjs', () => ({
  spellIconURL: (spellId) => `icon-${spellId}.png`,
  warmSpellIcons: vi.fn(),
}))

const { createMobileSpellbook } = await import('../../web/spellbook.mjs')
const user = userEvent.setup()

function mount() {
  const book = mountSpellbook(createMobileSpellbook)

  const buttons = (name) =>
    within(book.panel).queryAllByRole('button', { name })

  const press = async (name) => user.click(buttons(name)[0])

  const reuse = () =>
    buttons(/^(?:Reuse last spell|Magic <Arrow>)/u).find(
      (button) => !button.hasAttribute('aria-pressed'),
    )

  return {
    ...book,
    get panel() {
      return book.panel
    },
    press,
    reuse,
    cast: () => press(/^(?:Choose target|Cast spell|View spell)/u),
    title: () => within(book.panel).getByRole('heading', { level: 2 }),
  }
}

const flush = () => new Promise((resolve) => queueMicrotask(resolve))

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

function inject(panel, attributes) {
  const button = document.createElement('button')

  for (const [name, value] of Object.entries(attributes))
    button.setAttribute(name, value)

  panel.append(button)
  button.click()
  button.remove()
}

it('sends navigation commands and closes the book', async () => {
  const book = mount()

  book.spellbook.update(bookState({}, { inCombat: false, combatSpells: false }))
  await user.click(screen.getByRole('tab', { name: 'Combat spells' }))

  expect(book.command).toHaveBeenLastCalledWith(70, 1)

  await chooseOption(await materialField('Magic school'), 'Fire')

  expect(book.command).toHaveBeenLastCalledWith(51, 3)

  await editUnrelatedField(user, book.panel)
  inject(book.panel, { 'data-school': '2' })

  expect(book.command).toHaveBeenLastCalledWith(51, 2)

  inject(book.panel, { 'data-page': '-1' })

  expect(book.command).toHaveBeenLastCalledWith(50, -1)

  inject(book.panel, { 'data-other': '' })
  await user.click(book.title())
  await book.press(/^Close/u)

  expect(book.command).toHaveBeenLastCalledWith(0)
  expect(book.command).toHaveBeenCalledTimes(5)
})

it('remembers the last successful spell per hero and reuses it', async () => {
  const book = mount()
  const { reuse } = book

  book.spellbook.update(bookState())

  expect(reuse().disabled).toBe(true)

  await book.cast()

  expect(book.command).toHaveBeenLastCalledWith(49, 15)

  book.spellbook.update({
    mode: 'battle',
    heroId: 7,
    heroMana: 20,
    spellTargeting: true,
  })
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 15 })
  book.spellbook.update(bookState({ heroId: 8 }))

  expect(reuse().disabled).toBe(true)

  book.spellbook.update(bookState({}, { mana: 15 }))

  expect(reuse().disabled).toBe(false)
  expect(reuse().textContent).toMatch(/Magic <Arrow>\s*5 mana/)

  await user.click(reuse())

  expect(book.command).toHaveBeenLastCalledWith(49, 15)

  book.spellbook.update({ mode: 'map' })
  book.spellbook.update(bookState({}, { mana: 16 }))
  await flush()

  expect(book.command).toHaveBeenCalledTimes(2)

  await user.click(reuse())

  expect(book.command).toHaveBeenLastCalledWith(49, 15)
  expect(book.command).toHaveBeenCalledTimes(3)
})

it('drops a pending spell after cancellation, hero change or reopening without debit', async () => {
  const book = mount()

  book.spellbook.update(bookState())
  await book.cast()
  book.spellbook.update({ mode: 'map', heroId: 7 })
  book.spellbook.update(bookState())
  await book.cast()
  book.spellbook.update({
    ...bookState({ heroId: 8 }),
    spellbook: undefined,
    heroMana: 1,
  })
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 1 })
  book.spellbook.update(bookState())

  expect(book.reuse().disabled).toBe(true)

  await book.cast()
  book.spellbook.update({ mode: 'battle', heroId: 7 })
  book.spellbook.update(bookState())
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 0 })
  book.spellbook.update(bookState())

  expect(book.reuse().disabled).toBe(true)
})

async function rememberAdventureSpell(book) {
  book.spellbook.update(
    bookState(
      {},
      {
        inCombat: false,
        combatSpells: false,
        school: 0,
        page: 2,
        pages: 3,
        spells: [{ ...spells[0], nativePage: 2 }],
      },
    ),
  )
  await book.cast()
  book.spellbook.update({ mode: 'map', heroId: 7, heroMana: 10 })
  book.spellbook.update({ mode: 'map', heroId: 7 })
}

it('navigates context, school and page to reach the remembered spell', async () => {
  const book = mount()

  await rememberAdventureSpell(book)

  const other = [spells[1]]

  book.spellbook.update(
    bookState({}, { inCombat: false, combatSpells: true, spells: other }),
  )
  await user.click(book.reuse())

  expect(book.command).toHaveBeenLastCalledWith(70, 0)

  book.spellbook.update(
    bookState({}, { inCombat: false, combatSpells: true, spells: other }),
  )
  await flush()

  expect(book.command).toHaveBeenCalledTimes(2)

  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: false, school: -1, spells: other },
    ),
  )
  await flush()

  expect(book.command).toHaveBeenLastCalledWith(51, 1)

  book.spellbook.update(
    bookState(
      {},
      { inCombat: true, school: 0, page: 0, pages: 3, spells: other },
    ),
  )
  await flush()

  expect(book.command).toHaveBeenLastCalledWith(50, 1)

  book.spellbook.update(
    bookState({}, { school: 0, page: 3, pages: 4, spells: other }),
  )
  await flush()

  expect(book.command).toHaveBeenLastCalledWith(50, -1)

  book.spellbook.update(
    bookState({}, { school: 0, page: 2, pages: 2, spells: other }),
  )
  await flush()

  expect(book.command).toHaveBeenCalledTimes(5)
})

it('abandons a reuse when the spell is unavailable and guards the reuse button', async () => {
  const book = mount()

  await rememberAdventureSpell(book)
  book.spellbook.update(
    bookState({}, { school: 0, spells: [{ ...spells[0], enabled: false }] }),
  )
  await user.click(book.reuse())

  expect(book.command).toHaveBeenCalledTimes(1)

  book.spellbook.update(bookState({}, { school: 0, mana: 1 }))
  inject(book.panel, { 'data-reuse': '' })
  book.spellbook.update(bookState({}, { readOnly: true }))
  inject(book.panel, { 'data-reuse': '' })
  book.spellbook.update({ mode: 'battle', heroId: 7, spellTargeting: true })
  book.spellbook.update(bookState({}, { mana: 1 }))

  expect(book.reuse().disabled).toBe(true)

  book.spellbook.update({ mode: 'map', heroId: 7 })
  book.spellbook.update(bookState({}, { readOnly: true }))

  expect(book.reuse()).toBeUndefined()

  await flush()

  expect(book.command).toHaveBeenCalledTimes(1)

  const fresh = mount()

  fresh.spellbook.update(bookState())
  inject(fresh.panel, { 'data-reuse': '' })

  expect(fresh.command).not.toHaveBeenCalled()
})

it('clears combat-context reuse on close and disables it without mana', async () => {
  const book = mount()

  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: true, school: 0, spells: [spells[0]] },
    ),
  )
  await book.cast()
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 1 })
  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: false, spells: [spells[1]] },
    ),
  )
  await user.click(book.reuse())

  expect(book.command).toHaveBeenLastCalledWith(70, 1)

  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: true, school: 0, spells: [spells[0]] },
    ),
  )
  book.spellbook.update({ mode: 'battle', heroId: 7 })
  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: false, spells: [spells[1]], mana: 30 },
    ),
  )
  book.spellbook.update({ mode: 'map', heroId: 7 })
  await flush()
  book.spellbook.update({ mode: 'battle', heroId: 7 })
  book.spellbook.update(bookState({}, { mana: 1 }))

  expect(book.reuse().disabled).toBe(true)

  await flush()
  await book.press(/^Bless/u)
  inject(book.panel, { 'data-cast-spell': '' })

  expect(book.command).toHaveBeenCalledTimes(2)
})
