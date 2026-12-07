import assert from 'node:assert/strict'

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
    mana: 30,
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
]

export async function assertSpellbookStateScreen(page, screen) {
  const book = page.locator('.mobile-spellbook')
  const cast = book.locator('[data-cast-spell]')
  await cast.waitFor()
  if (screen === 'spellbook-unavailable') {
    await book.locator('.spell-warning').waitFor()
    assert(await cast.isDisabled())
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
