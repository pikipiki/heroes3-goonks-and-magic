import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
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
const mount = () => mountSpellbook(createMobileSpellbook)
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

it('sends navigation commands and closes the book', () => {
  const book = mount()
  book.spellbook.update(bookState({}, { inCombat: false, combatSpells: false }))
  book.click('[data-spell-context="1"]')
  expect(book.command).toHaveBeenLastCalledWith(70, 1)
  const select = book.panel.querySelector('[data-school-select]')
  select.value = '3'
  select.dispatchEvent(new Event('change', { bubbles: true }))
  expect(book.command).toHaveBeenLastCalledWith(51, 3)
  book.panel
    .querySelector('h2')
    .dispatchEvent(new Event('change', { bubbles: true }))
  inject(book.panel, { 'data-school': '2' })
  expect(book.command).toHaveBeenLastCalledWith(51, 2)
  inject(book.panel, { 'data-page': '-1' })
  expect(book.command).toHaveBeenLastCalledWith(50, -1)
  inject(book.panel, { 'data-other': '' })
  book.panel.querySelector('h2').click()
  book.click('[data-close-book]')
  expect(book.command).toHaveBeenLastCalledWith(0)
  expect(book.command).toHaveBeenCalledTimes(5)
})

it('remembers the last successful spell per hero and reuses it', async () => {
  const book = mount()
  expect(book.spellbook.reuseLast()).toBe(false)
  book.spellbook.update(bookState())
  book.click('[data-cast-spell]')
  expect(book.command).toHaveBeenLastCalledWith(49, 15)
  book.spellbook.update({
    mode: 'battle',
    heroId: 7,
    heroMana: 20,
    spellTargeting: true,
  })
  expect(book.spellbook.lastSpell()).toBeNull()
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 15 })
  expect(book.spellbook.lastSpell()).toMatchObject({ id: 15, cost: 5, hero: 7 })
  expect(book.spellbook.lastSpell({ heroName: 'x' })).toBeNull()
  expect(book.spellbook.lastSpell({})).toBeNull()
  expect(book.spellbook.lastSpell(null)).toBeNull()
  book.spellbook.update(bookState({}, { mana: 15 }))
  const reuse = book.panel.querySelector('[data-reuse]')
  expect(reuse.disabled).toBe(false)
  expect(reuse.textContent).toMatch(/Magic <Arrow>\s*5 mana/)
  reuse.click()
  expect(book.command).toHaveBeenLastCalledWith(49, 15)
  book.spellbook.update({ mode: 'map' })
  expect(book.spellbook.reuseLast({ heroId: 7 })).toBe(true)
  book.spellbook.update(bookState({}, { mana: 16 }))
  await flush()
  expect(book.command).toHaveBeenLastCalledWith(49, 15)
  expect(book.command).toHaveBeenCalledTimes(3)
})

it('drops a pending spell after cancellation, hero change or reopening without debit', () => {
  const book = mount()
  book.spellbook.update(bookState())
  book.click('[data-cast-spell]')
  book.spellbook.update({ mode: 'map', heroId: 7 })
  book.spellbook.update(bookState())
  book.click('[data-cast-spell]')
  book.spellbook.update({
    ...bookState({ heroId: 8 }),
    spellbook: undefined,
    heroMana: 1,
  })
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 1 })
  expect(book.spellbook.lastSpell()).toBeNull()
  book.spellbook.update(bookState())
  book.click('[data-cast-spell]')
  book.spellbook.update({ mode: 'battle', heroId: 7 })
  book.spellbook.update(bookState())
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 0 })
  expect(book.spellbook.lastSpell()).toBeNull()
})

function rememberAdventureSpell(book) {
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
  book.click('[data-cast-spell]')
  book.spellbook.update({ mode: 'map', heroId: 7, heroMana: 10 })
  book.spellbook.update({ mode: 'map', heroId: 7 })
}

it('navigates context, school and page to reach the remembered spell', async () => {
  const book = mount()
  rememberAdventureSpell(book)
  expect(book.spellbook.lastSpell()).toMatchObject({
    page: 2,
    school: 0,
    combatSpells: false,
  })
  const other = [spells[1]]
  book.spellbook.update(
    bookState({}, { inCombat: false, combatSpells: true, spells: other }),
  )
  book.click('[data-reuse]')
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
  rememberAdventureSpell(book)
  book.spellbook.update(
    bookState({}, { school: 0, spells: [{ ...spells[0], enabled: false }] }),
  )
  book.click('[data-reuse]')
  expect(book.command).toHaveBeenCalledTimes(1)
  book.spellbook.update(bookState({}, { school: 0, mana: 1 }))
  inject(book.panel, { 'data-reuse': '' })
  book.spellbook.update(bookState({}, { readOnly: true }))
  inject(book.panel, { 'data-reuse': '' })
  expect(book.spellbook.reuseLast()).toBe(true)
  book.spellbook.update({ mode: 'battle', heroId: 7, spellTargeting: true })
  book.spellbook.update(bookState({}, { mana: 1 }))
  expect(book.spellbook.reuseLast()).toBe(true)
  book.spellbook.update({ mode: 'map', heroId: 7 })
  book.spellbook.update(bookState({}, { mana: 1 }))
  expect(book.spellbook.reuseLast()).toBe(true)
  book.spellbook.update({ mode: 'map', heroId: 7 })
  book.spellbook.update(bookState({}, { readOnly: true }))
  await flush()
  expect(book.command).toHaveBeenCalledTimes(1)
  const fresh = mount()
  inject(fresh.panel, { 'data-reuse': '' })
  expect(fresh.command).not.toHaveBeenCalled()
})

it('covers combat-context reuse, cleared reuses and pending reuse without mana', async () => {
  const book = mount()
  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: true, school: 0, spells: [spells[0]] },
    ),
  )
  book.click('[data-cast-spell]')
  book.spellbook.update({ mode: 'battle', heroId: 7, heroMana: 1 })
  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: false, spells: [spells[1]] },
    ),
  )
  book.click('[data-reuse]')
  expect(book.command).toHaveBeenLastCalledWith(70, 1)
  book.spellbook.update({ mode: 'battle', heroId: 7 })
  expect(book.spellbook.reuseLast()).toBe(true)
  book.spellbook.update(
    bookState(
      {},
      { inCombat: false, combatSpells: false, spells: [spells[1]], mana: 30 },
    ),
  )
  book.spellbook.update({ mode: 'map', heroId: 7 })
  await flush()
  book.spellbook.update({ mode: 'battle', heroId: 7 })
  expect(book.spellbook.reuseLast()).toBe(true)
  book.spellbook.update(bookState({}, { mana: 1 }))
  await flush()
  book.click('[data-spell="30"]')
  inject(book.panel, { 'data-cast-spell': '' })
  expect(book.command).toHaveBeenCalledTimes(2)
})
