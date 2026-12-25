import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { setSpellOneClick } from '../../web/battle-preferences.mjs'
import { failImage } from './browser-signal-fixtures.mjs'
import { bookState, mountSpellbook, spells } from './spellbook-fixtures.mjs'

const scroll = vi.hoisted(() => ({
  choose: vi.fn((spell, run) => run()),
  accept: vi.fn((book) => book),
  reset: vi.fn(),
}))

vi.mock('../../web/spell-scroll.mjs', () => ({
  createSpellScroll: (send) => Object.assign(scroll, { send }),
}))
vi.mock('../../web/spell-icons.mjs', () => ({
  spellIconURL: (spellId) => `icon-${spellId}.png`,
  warmSpellIcons: vi.fn(),
}))

const { createMobileSpellbook } = await import('../../web/spellbook.mjs')

const mount = () => mountSpellbook(createMobileSpellbook)

const page = () => screen.queryByRole('region', { name: 'Spellbook' })

const title = () =>
  screen.getByRole('heading', { level: 2, name: /^Spellbook/u }).textContent

const spellRow = (name) => screen.getByRole('button', { name })

const castButton = () =>
  screen.queryByRole('button', {
    name: /^(?:Cast spell|View spell|Choose target)/u,
  })

const closeButton = () =>
  screen.getByRole('button', { name: /^(?:Close|Fermer)$/u })

const press = (name) => userEvent.click(spellRow(name))

const icon = (name) => within(spellRow(name)).queryByAltText('')

afterEach(() => {
  vi.restoreAllMocks()
  setSpellOneClick(false)
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('mounts the combat book only when it is open', async () => {
  const book = mount()

  book.spellbook.update({ mode: 'map' })

  expect(book.spellbook.active).toBe(false)
  expect(page()).toBeNull()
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
  expect(title()).toMatch(/20 \/ 40 mana/)
  expect(screen.getByText('Power 3 → 5')).toBeTruthy()
  expect(spellRow(/Magic <Arrow>/u).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText('Deals damage.')).toBeTruthy()
  expect(screen.getByText(/Enemy/u)).toBeTruthy()
  expect(castButton().textContent).toMatch(/Choose target · 5 mana/)
  expect(spellRow('Reuse last spell').disabled).toBe(true)

  const calls = scroll.accept.mock.calls.length

  book.spellbook.update(
    bookState(
      {},
      { manaLimit: 40, heroSpellPower: { original: 3, effective: 5 } },
    ),
  )

  expect(scroll.accept.mock.calls.length).toBe(calls + 1)

  const previous = closeButton()

  book.spellbook.update({ mode: 'battle' })

  expect(page()).toBeNull()
  expect(previous.isConnected).toBe(false)

  await userEvent.click(previous)

  expect(book.command).not.toHaveBeenCalled()

  book.spellbook.update(bookState())

  expect(closeButton()).not.toBe(previous)
})

it('selects spells, warns about mana or availability and casts', async () => {
  const book = mount()

  book.spellbook.update(bookState({ heroId: undefined, heroName: 'Orrin' }))
  await press(/Bless/u)

  expect(screen.getByText('Not enough mana')).toBeTruthy()
  expect(castButton().disabled).toBe(true)

  await userEvent.click(castButton())
  await press(/Armageddon/u)

  expect(screen.getByText('Spell unavailable now')).toBeTruthy()
  expect(castButton().textContent).toMatch(/^Cast spell/)

  spellRow(/Magic <Arrow>/u).dataset.spell = '99'
  await press(/Magic <Arrow>/u)

  expect(spellRow(/Armageddon/u).getAttribute('aria-pressed')).toBe('true')

  spellRow(/Magic <Arrow>/u).dataset.spell = '15'
  await press(/Magic <Arrow>/u)
  await userEvent.click(castButton())

  expect(book.command).toHaveBeenCalledExactlyOnceWith(49, 15)

  await userEvent.click(castButton())

  expect(book.command).toHaveBeenCalledTimes(1)
})

it('casts with one tap in combat when the preference is on', async () => {
  setSpellOneClick(true)

  const book = mount()

  book.spellbook.update(bookState({ heroId: undefined }))
  await press(/Magic <Arrow>/u)

  expect(book.command).toHaveBeenCalledWith(49, 15)

  await press(/Bless/u)

  expect(book.command).toHaveBeenCalledOnce()
})

it('renders adventure browsing, French labels, empty books and read-only inspection', async () => {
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
  expect(castButton().textContent).toMatch(/^View spell/)
  expect(screen.getByRole('combobox', { name: 'École de magie' })).toBeTruthy()
  expect(title()).toMatch(/0 mana/)

  book.spellbook.update(
    bookState({}, { inCombat: false, combatSpells: false, school: 7 }),
  )

  expect(book.panel.dataset.spellPalette).toBe('0')
  expect(castButton().textContent).toMatch(/^Cast spell/)

  book.spellbook.update(
    bookState(
      {},
      { spells: undefined, heroSpellPower: { original: 2, effective: 2 } },
    ),
  )

  expect(screen.getByText(/No spells in this category/u)).toBeTruthy()
  expect(screen.getByText(/Select a spell/u)).toBeTruthy()
  expect(screen.queryByText(/Puissance|→/u)).toBeNull()

  book.spellbook.update(
    bookState(
      {},
      { readOnly: true, spells: [{ ...spells[1], target: 'other' }] },
    ),
  )

  expect(screen.getByText(/consultation uniquement/u)).toBeTruthy()
  expect(castButton()).toBeNull()
  expect(
    screen.getAllByRole('button').map((button) => button.textContent),
  ).toEqual(['✕', expect.stringContaining('Bless')])
  expect(
    screen.queryByText(/Not enough mana|Spell unavailable now/u),
  ).toBeNull()
  expect(
    screen.queryByText(/Ally|Enemy|Battlefield tile|Creature|No target/u),
  ).toBeNull()

  localeSession.language = 'en'
  book.spellbook.update(bookState({}, { readOnly: true, spells: [] }))

  expect(book.panel.textContent).toMatch(
    /Hero for hire spellbook · read only\./,
  )

  book.spellbook.update(
    bookState({}, { heroSpellPower: { original: Number.NaN, effective: 3 } }),
  )

  expect(screen.queryByText(/Power|→/u)).toBeNull()
  expect(castButton()).not.toBeNull()
})

it('replaces a missing icon with the native capture or removes it', async () => {
  const book = mount()

  book.spellbook.update(bookState())

  const arrow = /Magic <Arrow>/u

  failImage(icon(arrow))

  expect(icon(arrow)).toBeNull()

  const original = document.createElement('canvas')

  original.id = 'canvas'
  document.body.append(original)

  const drawImage = vi.fn()

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  })
  book.spellbook.update(bookState({}, { mana: 29 }))

  const replaced = icon(arrow)
  const symbol = replaced.parentElement

  failImage(replaced)

  expect(drawImage).toHaveBeenCalledWith(original, 10, 20, 65, 64, 0, 0, 65, 64)
  expect(replaced.isConnected).toBe(false)
  expect(symbol.firstElementChild).toBeInstanceOf(HTMLCanvasElement)

  const other = icon(/Bless/u)

  failImage(other)

  expect(other.isConnected).toBe(false)

  const unknown = icon(/Armageddon/u)

  unknown.dataset.icon = '999'
  failImage(unknown)

  expect(unknown.isConnected).toBe(false)

  failImage(screen.getByRole('heading', { level: 2 }))

  expect(screen.getByRole('heading', { level: 2 })).toBeTruthy()
})

it('shows the French spell power and spells without description', async () => {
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

  expect(screen.getByText('Puissance 2 → 4')).toBeTruthy()
  expect(screen.getByRole('article').lastElementChild.textContent).toBe('')
})

it('sends the page chosen by scrolling the book to the game', () => {
  const book = mount()

  scroll.send('spellPage', 2)

  expect(book.command).toHaveBeenCalledExactlyOnceWith('spellPage', 2)
})
