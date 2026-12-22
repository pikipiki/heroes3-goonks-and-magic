import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const translations = Object.fromEntries(
  Object.entries({ fr: 'french', en: 'english' }).map(([language, file]) => [
    language,
    JSON.parse(
      readFileSync(
        new URL(
          `../../mod/tum-era/content/translation/tum-era-ui-${file}.json`,
          import.meta.url,
        ),
      ),
    ),
  ]),
)

const map = {
  mode: 'map',
  mithrilEnabled: false,
  mithrilDisplayEnabled: true,
  mithril: { amount: 100, offers: [], revision: 0 },
}

export const mithrilPriceScreenCases = [
  ['mithril-prices-closed', map],
  ['mithril-prices-open', map],
]

async function openInformation(page, language) {
  const catalogue = translations[language]
  const label = (key) => catalogue['tum-era.mithril.display.' + key]
  const information = {
    total: label('total').replace('%d', '100').replace('%s', label('plural')),
    title: label('title'),
    help: label('help'),
    prices: Array.from({ length: 11 }, (_entry, index) =>
      label('price.' + index),
    ),
  }
  const launcher = page.locator('[data-mithril-open]')
  await launcher
    .or(page.getByRole('button', { name: /^(Autres actions|More actions)$/ }))
    .filter({ visible: true })
    .first()
    .waitFor()
  if (!(await launcher.isVisible())) {
    await page.locator('.mobile-nav > .ui-overflow-trigger').tap()
  }
  await launcher.tap()
  assert.deepEqual(
    await page.evaluate(() => calls.filter(([command]) => command === 1201)),
    [[1201, 1, 0, 0, 0, 0]],
  )
  await page.evaluate((information) => {
    const state = window.goonkMobileState
    dispatchEvent(
      new CustomEvent('goonk-state', {
        detail: { ...state, mithril: { ...state.mithril, information } },
      }),
    )
  }, information)
  await page.locator('.mithril-panel').waitFor()
}

export async function assertMithrilPriceScreen(page, screen, language) {
  await openInformation(page, language)
  const panel = page.locator('.mithril-panel')
  const prices = panel.locator('[data-mithril-prices]')
  const priceList = panel.locator('#mithril-price-list')
  await prices.waitFor()
  assert.equal(await panel.locator('[data-mithril-buy]').count(), 0)
  if (screen === 'mithril-prices-closed') {
    assert.equal(await prices.getAttribute('aria-expanded'), 'false')
    if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') {
      assert.equal(await priceList.count(), 0)
    }
    return
  }
  await prices.tap()
  assert.equal(await prices.getAttribute('aria-expanded'), 'true')
  assert.equal(await prices.getAttribute('aria-controls'), 'mithril-price-list')
  assert.equal(await priceList.locator('li').count(), 11)
  await panel.locator('#mithril-title').tap()
  assert.equal(
    await prices.evaluate((button) => button.matches(':hover')),
    false,
  )
  assert(await priceList.isVisible())
  assert.equal(
    await panel
      .locator('.mithril-content')
      .evaluate((content) => content.scrollWidth <= content.clientWidth + 1),
    true,
  )
}
