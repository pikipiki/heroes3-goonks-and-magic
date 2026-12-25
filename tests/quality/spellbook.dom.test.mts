import { screen, waitFor, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createMobileSpellbook } from '../../generated/web/spellbook.mjs'
import { failImage } from './browser-signal-fixtures.mjs'
import {
  chooseOption,
  materialField,
  setupUser,
} from './mobile-user-fixtures.mjs'
import { ARROW, BLESS, frameOf } from './spellbook-fixtures.mts'
import type { MobileSpellbook } from '../../src/browser/spellbook.mts'

const CLOSE = 0
const CAST = 49
const CHOOSE_SCHOOL = 51
const CHOOSE_CONTEXT = 70
const FIRE_INDEX = 3
const BOOK_NAME = /^(?:Spellbook|Livre de sorts)$/u
const NATIVE_SCALE = 2
const command = vi.fn()

interface OpenedBook {
  readonly book: MobileSpellbook
  readonly playArea: HTMLElement
}

function mountBook(): OpenedBook {
  const root = document.createElement('main')
  const playArea = document.createElement('div')

  playArea.className = 'mobile-play'
  root.append(playArea)
  document.body.replaceChildren(root)

  return { book: createMobileSpellbook({ root, command }), playArea }
}

function panel(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: BOOK_NAME })
}

async function press(name: RegExp | string): Promise<void> {
  await setupUser().click(await screen.findByRole('button', { name }))
}

function expectNoBook(): Promise<void> {
  return waitFor(() =>
    expect(screen.queryByRole('region', { name: BOOK_NAME })).toBeNull(),
  )
}

beforeEach(() => {
  setLanguage('en')
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('shows the book only while the engine keeps it open', async () => {
  const { book } = mountBook()

  book.update({ mode: 'map' })

  expect(book.active).toBe(false)

  book.update(frameOf())

  const region = await panel()

  expect(book.active).toBe(true)
  expect(region.dataset).toMatchObject({
    browsing: 'false',
    scrolling: 'true',
    readOnly: 'false',
    spellPalette: '0',
    hasReuse: 'false',
  })

  book.update(frameOf({ inCombat: false, school: 2, readOnly: true }))

  expect(region.dataset).toMatchObject({
    browsing: 'true',
    scrolling: 'false',
    readOnly: 'true',
    spellPalette: '2',
  })

  book.update({ mode: 'battle' })
  await expectNoBook()

  expect(book.active).toBe(false)
  expect(command).not.toHaveBeenCalled()
})

it('sends every choice of the player to the engine', async () => {
  const { book } = mountBook()

  book.update(frameOf({ inCombat: false, combatSpells: false }))
  await setupUser().click(
    await screen.findByRole('tab', { name: 'Combat spells' }),
  )

  expect(command).toHaveBeenLastCalledWith(CHOOSE_CONTEXT, 1)

  await chooseOption(await materialField('Magic school'), 'Fire')

  expect(command).toHaveBeenLastCalledWith(CHOOSE_SCHOOL, FIRE_INDEX)

  book.update(
    frameOf({ inCombat: false, combatSpells: false, school: 0, mana: 19 }),
  )
  await screen.findByText('19 / 40 mana')
  await press(/^Cast spell/u)

  expect(command).toHaveBeenLastCalledWith(CAST, ARROW.id)

  await press('Close')

  expect(command).toHaveBeenLastCalledWith(CLOSE)
  expect(command).toHaveBeenCalledTimes(4)
})

it('offers the last spell of the hero, known by number or by name', async () => {
  const { book } = mountBook()

  for (const hero of [{ heroId: 7 }, { heroId: null, heroName: 'Orrin' }, {}]) {
    book.update({ ...frameOf(), heroId: null, ...hero })
    await press(/^Choose target/u)
    book.update({ mode: 'battle', heroMana: 15, ...hero })
    book.update({ ...frameOf({ mana: 15 }), heroId: null, ...hero })

    const reuse = await screen.findByTitle(ARROW.name)

    expect(reuse.textContent).toBe('Magic <Arrow>5 mana')

    book.update({ mode: 'map' })
    await expectNoBook()
  }
})

it('draws the native picture when a spell icon is missing', async () => {
  const drawImage = vi.fn()
  const { book } = mountBook()
  const native = document.createElement('canvas')

  function createContext(): { drawImage: typeof drawImage } {
    return { drawImage }
  }

  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: createContext,
  })
  native.id = 'canvas'
  native.width = 800 * NATIVE_SCALE
  native.height = 600 * NATIVE_SCALE
  book.update(frameOf({ spells: [ARROW, BLESS] }))

  const bless = await screen.findByRole('button', { name: /^Bless/u })
  const spell = screen.getByRole('button', { name: /^Magic <Arrow>/u })

  failImage(within(bless).getByAltText(''))
  await waitFor(() => expect(within(bless).queryByAltText('')).toBeNull())

  expect(drawImage).not.toHaveBeenCalled()

  document.body.append(native)
  failImage(within(spell).getByAltText(''))
  await waitFor(() => expect(drawImage).toHaveBeenCalledOnce())

  expect(drawImage).toHaveBeenCalledWith(native, 20, 40, 130, 128, 0, 0, 65, 64)
})

it('keeps the last book when the engine sends something else', async () => {
  const report = vi.fn()
  const { book } = mountBook()

  vi.stubGlobal('reportError', report)
  book.update(frameOf())
  await panel()
  book.update({ mode: 'spellbook', heroId: 7, spellbook: { mana: 'none' } })

  expect(report).toHaveBeenCalled()
  expect(await screen.findByRole('heading', { name: ARROW.name })).toBeTruthy()
})

it('changes language while the book is open', async () => {
  const { book } = mountBook()

  book.update(frameOf())
  await screen.findByRole('button', { name: /^Choose target/u })
  setLanguage('fr')

  expect(
    await screen.findByRole('button', { name: /^Choisir une cible/u }),
  ).toBeTruthy()
})
