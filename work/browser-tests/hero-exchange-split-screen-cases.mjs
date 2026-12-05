import assert from 'node:assert/strict'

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

export const heroExchangeSplitScreenCases = [
  ['hero-exchange-split-editing', encounter],
  ['hero-exchange-split-pending', encounter],
]

export async function assertHeroExchangeSplitScreen(page, screen) {
  const panel = page.locator('.hero-exchange-page')
  await panel.locator('[data-exchange-slot="0:0"]').tap()
  await panel.locator('[data-exchange-actions]').tap()
  await panel.locator('.exchange-actions-menu [data-exchange-split]').tap()
  await panel.locator('[data-exchange-slot="1:1"]').tap()
  const quantity = panel.locator('[data-exchange-quantity]')
  await quantity.fill('2')
  const confirm = panel.locator('[data-exchange-confirm]')
  assert(await confirm.isEnabled())
  if (screen === 'hero-exchange-split-editing') {
    assert.deepEqual(await page.evaluate(() => calls), [])
  } else {
    await confirm.tap()
    await quantity.waitFor({ state: 'detached' })
    assert(await confirm.isDisabled())
    assert.deepEqual(await page.evaluate(() => calls), [[94, 0, 0, 1, 2, 1]])
  }
}
