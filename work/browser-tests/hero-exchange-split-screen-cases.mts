import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Locator, Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const pikemen = { id: 1, name: 'Pikeman', count: 6 }
const emptyStack = { id: -1, name: '', count: 0 }
const encounter = {
  mode: 'hero-exchange',
  heroExchange: {
    troopsOnly: true,
    heroes: [
      {
        id: 21,
        name: 'Sylvia',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen, emptyStack] },
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: {
          needsLastStack: true,
          slots: [{ ...pikemen, count: 2 }, emptyStack],
        },
      },
    ],
  },
}

const creature = (
  identifier: number,
  name: string,
  count: number,
  stats?: { level: number; aiValue: number },
) => ({
  id: identifier,
  name,
  count,
  level: 4,
  aiValue: 500,
  attack: 8,
  defense: 8,
  health: 16,
  speed: 6,
  damageMin: 3,
  damageMax: 5,
  ...stats,
})
const twoHeroes = {
  mode: 'hero-exchange',
  heroExchange: {
    heroes: [
      {
        id: 21,
        name: 'Sylvia',
        owned: true,
        slots: [],
        army: {
          needsLastStack: true,
          slots: [creature(10, 'Pikeman', 13), emptyStack],
        },
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        slots: [],
        army: {
          needsLastStack: true,
          slots: [
            creature(12, 'Archangel', 5, { level: 7, aiValue: 8000 }),
            emptyStack,
          ],
        },
      },
    ],
  },
}

export const heroExchangeSplitScreenCases = [
  ['hero-exchange-split-troop-tabs', twoHeroes],
  ['hero-exchange-split-editing', encounter],
  ['hero-exchange-split-pending', encounter],
  [
    'hero-exchange-finish-with-waiting-troops',
    {
      ...encounter,
      heroExchange: { ...encounter.heroExchange, joining: true },
    },
  ],
] satisfies ScreenDefinition[]

async function assertFinishWithWaitingTroops(
  page: Page,
  panel: Locator,
  language: string,
): Promise<void> {
  await panel.locator('[data-exchange-close]:visible').tap()
  await panel
    .getByRole('button', {
      name: language === 'fr' ? 'Confirmer et terminer' : 'Confirm and finish',
    })
    .waitFor()
  assert.equal(await panel.locator('[data-exchange-close]:visible').count(), 0)
  const summary = await panel.locator('.exchange-summary').textContent()

  if (summary === null) {
    throw new Error('Missing exchange summary')
  }

  assert.match(
    summary,
    language === 'fr'
      ? /Terminer sans ces troupes/
      : /Finish without these units/,
  )
  assert.deepEqual(await page.evaluate(() => calls), [])
}

async function assertTroopTabs(panel: Locator): Promise<void> {
  await panel.locator('[data-exchange-tab=troops]').click()
  const selected = panel.locator('.exchange-tabs [aria-selected=true]')
  assert.equal(await selected.getAttribute('data-exchange-tab'), 'troops')
  const card = await panel
    .locator('.exchange-slot-cell:has([data-exchange-slot="0:0"])')
    .boundingBox()
  const advice = await panel
    .locator('[data-exchange-advice="0:0"]')
    .boundingBox()
  if (card === null || advice === null) {
    throw new Error('Missing troop card or advice bounds')
  }

  const rightInset = card.x + card.width - advice.x - advice.width
  const topInset = advice.y - card.y
  assert(
    rightInset >= 0 && rightInset <= 8 && topInset >= 0 && topInset <= 8,
    'Info sits inside the top right of the card',
  )
}

export async function assertHeroExchangeSplitScreen(
  page: Page,
  screen: string,
  language: string,
): Promise<void> {
  const panel = page.locator('.hero-exchange-page')
  if (screen === 'hero-exchange-split-troop-tabs') {
    await assertTroopTabs(panel)
    return
  }
  if (screen === 'hero-exchange-finish-with-waiting-troops') {
    await assertFinishWithWaitingTroops(page, panel, language)
    return
  }
  await panel.locator('[data-exchange-slot="0:0"]').tap()
  await panel.locator('[data-exchange-actions]').tap()
  await panel.locator('.exchange-actions-menu [data-exchange-split]').tap()
  await panel.locator('[data-exchange-slot="1:1"]').click()
  const quantity = panel.locator('[data-exchange-quantity]')
  await quantity.fill('2')
  const confirm = panel.locator('[data-exchange-confirm]')
  assert(await confirm.isEnabled())
  if (screen === 'hero-exchange-split-editing') {
    assert.deepEqual(await page.evaluate(() => calls), [])
  } else {
    await confirm.click()
    await quantity.waitFor({ state: 'detached' })
    assert(await confirm.isDisabled())
    assert.deepEqual(await page.evaluate(() => calls), [[94, 0, 0, 1, 2, 1]])
  }
}
