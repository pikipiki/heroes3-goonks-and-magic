import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const offers = {
  mode: 'market',
  turn: true,
  resourceTypes: [],
  marketQuotes: [[0, 6, 2, 25]],
  resources: [8, 0, 0, 0, 0, 0, 10],
}

export const marketScreenCases = [
  ['market-shortage', { ...offers, resources: [1, 0, 0, 0, 0, 0, 10] }],
  ['market-pending', offers],
  ['market-confirmed', offers],
  ['market-unconfirmed', offers],
] satisfies ScreenDefinition[]

const labels = {
  fr: {
    shortage: 'Tu ne peux pas payer cet échange.',
    pending: 'Échange en cours…',
    confirmed: 'Échange effectué.',
    unconfirmed: 'Impossible de confirmer l’échange.',
  },
  en: {
    shortage: 'You cannot afford this exchange.',
    pending: 'Exchanging…',
    confirmed: 'Exchange completed.',
    unconfirmed: 'Exchange could not be confirmed.',
  },
}

export async function assertMarketScreen(
  page: Page,
  screen: string,
  language: keyof typeof labels,
): Promise<void> {
  const { shortage, pending, confirmed, unconfirmed } = labels[language]
  const market = page.locator('.market-page')
  const status = market.locator('.market-total')
  const exchange = market.locator('[data-market="trade"]')
  const quantity = market.getByRole('spinbutton')
  await market.locator('[data-side="give"] [data-resource-id="0"]').tap()
  await market.locator('[data-side="receive"] [data-resource-id="6"]').tap()
  if (screen === 'market-shortage') {
    await status.filter({ hasText: shortage }).waitFor()
    assert(await exchange.isDisabled())
    assert(await quantity.isDisabled())
    assert.equal(
      await page.evaluate(() => calls.some(([command]) => command === 73)),
      false,
    )
    return
  }

  await page.clock.install()
  await exchange.tap()
  await status.filter({ hasText: pending }).waitFor()
  assert.equal(await exchange.getAttribute('aria-busy'), 'true')
  assert(await quantity.isDisabled())
  assert.deepEqual(
    await page.evaluate(() => calls.filter(([command]) => command === 73)),
    [[73, 0, 6, 1, 2, 25]],
  )
  if (screen === 'market-pending') return

  if (screen === 'market-confirmed') {
    await page.evaluate(() => {
      const state = {
        ...window.goonkMobileState,
        resources: [6, 0, 0, 0, 0, 0, 35],
      }
      dispatchEvent(new CustomEvent('goonk-state', { detail: state }))
    })
    await status.filter({ hasText: confirmed }).waitFor()
  } else {
    await page.clock.fastForward(4100)
    await status.filter({ hasText: unconfirmed }).waitFor()
  }
  assert.equal(await exchange.getAttribute('aria-busy'), 'false')
  assert(await exchange.isEnabled())
  assert(await quantity.isEnabled())
}
