import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { setSpellOneClick } from '../../web/battle-preferences.mjs'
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

afterEach(() => {
  vi.restoreAllMocks()
  setSpellOneClick(false)
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('mounts the combat book only when it is open', () => {
  const book = mount()
  book.spellbook.update({ mode: 'map' })
  expect(book.spellbook.active).toBe(false)
  expect(book.panel).toBeNull()
  expect(scroll.reset).toHaveBeenCalled()
  book.spellbook.update(
    bookState(
      {},
      {
        manaLimit: 40,
        heroSpellPower: { original: 3, effective: 5 },
      },
    ),
  )
  expect(book.spellbook.active).toBe(true)
  expect(book.panel.dataset).toMatchObject({
    browsing: 'false',
    scrolling: 'true',
    readOnly: 'false',
    spellPalette: '0',
    hasReuse: 'false',
  })
  expect(book.panel.querySelector('h2').textContent).toMatch(/20 \/ 40 mana/)
  expect(book.panel.querySelector('.spell-effective-power').textContent).toBe(
    'Power 3 → 5',
  )
  expect(
    book.panel.querySelector('[data-spell="15"]').getAttribute('aria-pressed'),
  ).toBe('true')
  expect(book.panel.querySelector('.spell-selection').textContent).toMatch(
    /Deals damage\./,
  )
  expect(book.panel.querySelector('[data-spell-target]').textContent).toMatch(
    /Enemy/,
  )
  expect(book.panel.querySelector('[data-cast-spell]').textContent).toMatch(
    /Choose target · 5 mana/,
  )
  expect(book.panel.querySelector('[data-reuse]').disabled).toBe(true)
  const calls = scroll.accept.mock.calls.length
  book.spellbook.update(
    bookState(
      {},
      { manaLimit: 40, heroSpellPower: { original: 3, effective: 5 } },
    ),
  )
  expect(scroll.accept.mock.calls.length).toBe(calls + 1)
  const previous = book.panel.querySelector('[data-close-book]')
  book.spellbook.update({ mode: 'battle' })
  expect(book.panel).toBeNull()
  expect(previous.isConnected).toBe(false)
  previous.click()
  expect(book.command).not.toHaveBeenCalled()
  book.spellbook.update(bookState())
  expect(book.panel.querySelector('[data-close-book]')).not.toBe(previous)
})

it('selects spells, warns about mana or availability and casts', () => {
  const book = mount()
  book.spellbook.update(bookState({ heroId: undefined, heroName: 'Orrin' }))
  book.click('[data-spell="30"]')
  expect(book.panel.querySelector('.spell-warning').textContent).toBe(
    'Not enough mana',
  )
  expect(book.panel.querySelector('[data-cast-spell]').disabled).toBe(true)
  book.click('[data-cast-spell]')
  book.click('[data-spell="41"]')
  expect(book.panel.querySelector('.spell-warning').textContent).toBe(
    'Spell unavailable now',
  )
  expect(book.panel.querySelector('[data-cast-spell]').textContent).toMatch(
    /^Cast spell/,
  )
  book.panel.querySelector('[data-spell="15"]').dataset.spell = '99'
  book.click('[data-spell="99"]')
  book.click('[data-spell="41"]')
  book.panel.querySelector('[data-spell="41"]').dataset.spell = '15'
  book.click('[data-spell="15"]')
  book.click('[data-cast-spell]')
  expect(book.command).toHaveBeenCalledWith(49, 15)
  book.click('[data-cast-spell]')
  expect(book.command).toHaveBeenCalledTimes(1)
})

it('casts with one tap in combat when the preference is on', () => {
  setSpellOneClick(true)
  const book = mount()
  book.spellbook.update(bookState({ heroId: undefined }))
  book.click('[data-spell="15"]')
  expect(book.command).toHaveBeenCalledWith(49, 15)
  book.click('[data-spell="30"]')
  expect(book.command).toHaveBeenCalledOnce()
})

it('renders adventure browsing, French labels, empty books and read-only inspection', () => {
  localeSession.language = 'fr'
  const book = mount()
  book.spellbook.update(
    bookState(
      {},
      {
        inCombat: false,
        combatSpells: true,
        school: 2,
        spells: [spells[2]],
        mana: undefined,
      },
    ),
  )
  expect(book.panel.dataset.browsing).toBe('true')
  expect(book.panel.querySelector('[data-cast-spell]').textContent).toMatch(
    /^View spell/,
  )
  expect(book.panel.querySelector('select').getAttribute('aria-label')).toBe(
    'École de magie',
  )
  expect(book.panel.querySelector('h2').textContent).toMatch(/0 mana/)
  book.spellbook.update(
    bookState({}, { inCombat: false, combatSpells: false, school: 7 }),
  )
  expect(book.panel.dataset.spellPalette).toBe('0')
  expect(book.panel.querySelector('[data-cast-spell]').textContent).toMatch(
    /^Cast spell/,
  )
  book.spellbook.update(
    bookState(
      {},
      { spells: undefined, heroSpellPower: { original: 2, effective: 2 } },
    ),
  )
  expect(book.panel.querySelector('.spell-list').textContent).toMatch(
    /No spells in this category/,
  )
  expect(book.panel.querySelector('.spell-selection').textContent).toMatch(
    /Select a spell/,
  )
  expect(book.panel.querySelector('.spell-effective-power')).toBeNull()
  book.spellbook.update(
    bookState(
      {},
      { readOnly: true, spells: [{ ...spells[1], target: 'other' }] },
    ),
  )
  expect(
    book.panel.querySelector('.spell-inspection-note').textContent,
  ).toMatch(/consultation uniquement/)
  expect(book.panel.querySelector('[data-cast-spell]')).toBeNull()
  expect(book.panel.querySelector(':scope > footer')).toBeNull()
  expect(book.panel.querySelector('.spell-warning')).toBeNull()
  expect(book.panel.querySelector('[data-spell-target]')).toBeNull()
  localeSession.language = 'en'
  book.spellbook.update(bookState({}, { readOnly: true, spells: [] }))
  expect(book.panel.textContent).toMatch(
    /Hero for hire spellbook · read only\./,
  )
  book.spellbook.update(
    bookState({}, { heroSpellPower: { original: Number.NaN, effective: 3 } }),
  )
  expect(book.panel.querySelector('.spell-effective-power')).toBeNull()
  expect(
    book.panel.querySelector(':scope > footer [data-cast-spell]'),
  ).not.toBeNull()
})

it('replaces a missing icon with the native capture or removes it', () => {
  const book = mount()
  book.spellbook.update(bookState())
  const icon = () => book.panel.querySelector('[data-spell="15"] .spell-icon')
  icon().dispatchEvent(new Event('error'))
  expect(icon()).toBeNull()
  const original = document.createElement('canvas')
  original.id = 'canvas'
  document.body.append(original)
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  })
  book.spellbook.update(bookState({}, { mana: 29 }))
  icon().dispatchEvent(new Event('error'))
  expect(drawImage).toHaveBeenCalledWith(original, 10, 20, 65, 64, 0, 0, 65, 64)
  expect(book.panel.querySelector('[data-spell="15"] canvas')).not.toBeNull()
  const other = book.panel.querySelector('[data-spell="30"] .spell-icon')
  other.dispatchEvent(new Event('error'))
  expect(other.isConnected).toBe(false)
  const unknown = book.panel.querySelector('[data-spell="41"] .spell-icon')
  unknown.dataset.icon = '999'
  unknown.dispatchEvent(new Event('error'))
  expect(unknown.isConnected).toBe(false)
  book.panel.querySelector('h2').dispatchEvent(new Event('error'))
})

it('shows the French spell power and spells without description', () => {
  localeSession.language = 'fr'
  const book = mount()
  book.spellbook.update(
    bookState(
      {},
      {
        heroSpellPower: { original: 2, effective: 4 },
        spells: [{ ...spells[0], description: undefined }],
      },
    ),
  )
  expect(book.panel.querySelector('.spell-effective-power').textContent).toBe(
    'Puissance 2 → 4',
  )
  expect(book.panel.querySelector('.spell-selection > p').textContent).toBe('')
})
