import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Locator, Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const spell = {
  id: 15,
  name: 'Magic Arrow',
  level: 1,
  cost: 5,
  target: 'enemy',
  description: 'Deals damage to an enemy creature.',
  enabled: true,
}

const combat = {
  mode: 'spellbook',
  spellbook: {
    readOnly: false,
    combatSpells: true,
    scrollable: true,
    mana: 30,
    manaLimit: 40,
    page: 0,
    pages: 1,
    school: -1,
    inCombat: true,
    spells: [spell],
  },
}

export const spellbookStateScreenCases = [
  [
    'spellbook-unavailable',
    {
      ...combat,
      spellbook: {
        ...combat.spellbook,
        mana: 2,
        spells: [{ ...spell, enabled: false }],
      },
    },
  ],
  [
    'spellbook-missing-icon',
    {
      ...combat,
      spellbook: { ...combat.spellbook, spells: [{ ...spell, id: 9999 }] },
    },
  ],
  [
    'spellbook-reuse-confirmed',
    { ...combat, spellbook: { ...combat.spellbook, inCombat: false } },
  ],
] satisfies ScreenDefinition[]

export async function assertSpellbookStateScreen(
  page: Page,
  screen: string,
): Promise<void> {
  const book = page.locator('.mobile-spellbook')
  const cast = book.getByRole('button', {
    name: /^(?:Choose target|View spell|Choisir une cible|Voir le sort)/,
  })
  await cast.waitFor()
  if (screen === 'spellbook-unavailable') {
    await book.locator('.spell-warning').waitFor()
    assert(await cast.isDisabled())
    return
  }
  if (screen === 'spellbook-reuse-confirmed') {
    await assertSpellReuse(page, book, cast)
    return
  }
  await book
    .locator('.spell-icon:visible')
    .first()
    .waitFor({ state: 'detached' })
  if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') {
    assert.equal(await book.locator('.spell-icon').count(), 0)
  }
  assert(await cast.isEnabled())
  assert(await book.locator('.spell-selection h3').isVisible())
}

async function assertSpellReuse(
  page: Page,
  book: Locator,
  cast: Locator,
): Promise<void> {
  await cast.tap()
  assert.deepEqual(
    await page.evaluate(() => calls.at(-1)?.slice(0, 2)),
    [49, 15],
  )
  await page.evaluate(() => {
    const state = window.goonkMobileState
    if (state === undefined) {
      throw new Error('Missing mobile state')
    }

    const publish = (detail: unknown) =>
      dispatchEvent(new CustomEvent('goonk-state', { detail }))
    publish({ ...state, mode: 'battle', heroMana: 25, spellbook: undefined })
    publish({ ...state, spellbook: { ...state.spellbook, mana: 25 } })
  })
  const reuse = book.locator('[data-reuse]')
  await reuse.waitFor()
  assert(await reuse.isEnabled())
  assert.equal(await reuse.locator('img').count(), 1)
  const spellName = reuse.locator('strong')
  const layout = await spellName.evaluate(async (label) => {
    await document.fonts.ready
    const button = label.closest('button')

    if (button === null) {
      throw new Error('Missing spell button')
    }

    const buttonBounds = button.getBoundingClientRect()
    const labelBounds = label.getBoundingClientRect()
    return {
      wrapsAtWords: getComputedStyle(label).whiteSpace === 'normal',
      fitsWidth: label.scrollWidth <= label.clientWidth,
      fitsHeight:
        labelBounds.top >= buttonBounds.top &&
        labelBounds.bottom <= buttonBounds.bottom,
    }
  })
  assert.deepEqual(layout, {
    wrapsAtWords: true,
    fitsWidth: true,
    fitsHeight: true,
  })
}
