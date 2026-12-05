import assert from 'node:assert/strict'

const loading = { mode: 'dialog', sessionState: 5 }

export const adventureLoadingScreenCases = [
  ['adventure-loading-engine', loading],
  ['adventure-loading-first-window', loading],
]

export async function assertAdventureLoadingScreen(page, screen, language) {
  const root = page.locator('#mobile-app')
  const status = root.locator('.mobile-loading-status')
  await status.waitFor()
  if (screen === 'adventure-loading-first-window') {
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('goonk-state', {
          detail: { ...window.goonkMobileState, sessionState: 6 },
        }),
      )
    })
  }
  assert.equal(await root.getAttribute('data-ui-loading'), 'true')
  const name =
    language === 'fr' ? 'Chargement de l’aventure…' : 'Loading adventure…'
  assert.equal(await status.getByRole('progressbar', { name }).count(), 1)
  for (const selector of ['.mobile-nav', '.scene-hint', '.scene-tools']) {
    assert(await root.locator(selector).isHidden(), selector)
  }
  const box = await status.boundingBox()
  assert(box && box.y >= 0 && box.y + box.height <= page.viewportSize().height)
}
