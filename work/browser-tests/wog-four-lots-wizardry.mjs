import assert from 'node:assert/strict'
import {
  advanceDay,
  cancelDialog,
  expectDialog,
  mapTile,
  waitForMap,
} from './wog-four-lots-turns.mjs'

async function visit(page, command, targetX, targetY) {
  await command(page, 6)
  await mapTile(page, targetX, targetY, 1)
  await page.waitForFunction(() => goonkMobileState.hasPath)
  await command(page, 2)
}

function confirm(dialog) {
  return dialog.locator('[data-dialog-confirm]').tap()
}

async function heroGear(page, command) {
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  return page.evaluate(() => ({
    book: goonkMobileState.heroHasSpellbook,
    scrolls: [
      ...goonkMobileState.heroWindow.slots,
      ...goonkMobileState.heroWindow.backpack,
    ].filter(({ name, locked }) => !locked && /scroll/i.test(name)).length,
  }))
}

export async function verifyWizardryScroll(page, command) {
  const gold = () => page.evaluate(() => goonkMobileState.resources[6])
  await visit(page, command, 12, 13)
  await confirm(await expectDialog(page, /scroll|Haste/i))
  await waitForMap(page)
  assert.deepEqual(await heroGear(page, command), { book: false, scrolls: 1 })
  await command(page, 63)
  await waitForMap(page)
  const initialGold = await gold()
  await visit(page, command, 15, 14)
  const offers = await expectDialog(
    page,
    /Choose an attribute, a skill, a spell or a scroll/,
  )
  await offers
    .locator('[data-dialog-choice]')
    .filter({ hasText: /Haste/ })
    .tap()
  await confirm(offers)
  await confirm(
    await expectDialog(page, /1[ ,\u00a0\u202f]?050 gold.*250 gold/),
  )
  await waitForMap(page)
  await page.waitForFunction(
    (expected) => goonkMobileState.resources[6] === expected,
    initialGold - 1050,
  )
  assert.deepEqual(await heroGear(page, command), { book: true, scrolls: 0 })
  await command(page, 62, 17)
  await page.waitForFunction(() => goonkMobileState.mode === 'spellbook')
  await page
    .getByRole('tab', { name: /^(?:Combat spells|Sorts de combat)$/ })
    .tap()
  await page.waitForFunction(() =>
    goonkMobileState.spellbook?.spells?.some(
      ({ id: spellId }) => spellId === 53,
    ),
  )
  await page.getByRole('button', { name: /^(?:Close|Fermer)$/ }).tap()
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  await command(page, 63)
  await waitForMap(page)
  await visit(page, command, 17, 14)
  await confirm(await expectDialog(page, /already made a purchase here today/))
  await waitForMap(page)
  assert.equal(await gold(), initialGold - 1050)
  await advanceDay(page, command, 2)
  await visit(page, command, 15, 14)
  const renewed = await expectDialog(
    page,
    /Choose an attribute, a skill, a spell or a scroll/,
  )
  assert.equal(
    await renewed
      .locator('[data-dialog-choice]')
      .filter({ hasText: /Haste/ })
      .count(),
    0,
  )
  await cancelDialog(page)
  await waitForMap(page)
}
