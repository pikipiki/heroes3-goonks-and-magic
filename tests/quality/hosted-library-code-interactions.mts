import assert from 'node:assert/strict'

import type { Locator, Page } from 'playwright-core'
import type { SavedSeat } from '../../src/browser/hosted-seats.mts'

export async function verifySavedGameCode(
  page: Page,
  menu: Locator,
  savedGame: Pick<SavedSeat, 'matchId' | 'token'>,
  mobile: boolean,
): Promise<void> {
  await page.evaluate(() => {
    let attempts = 0
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        async writeText(): Promise<void> {
          attempts += 1
          if (attempts === 1) throw new Error('Clipboard permission denied')
        },
      },
    })
  })
  await menu.locator(`[data-saved-id="${savedGame.matchId}"]`).press('Enter')
  const panel = menu.locator('#hosted-saved-panel')
  const summary = panel
    .locator('.hosted-game-options [data-ui-accordion-summary]')
    .first()
  if (mobile) await summary.tap()
  else await summary.click()
  assert.equal(await summary.getAttribute('aria-expanded'), 'true')
  await panel
    .locator('.hosted-game-options')
    .first()
    .locator('.MuiCollapse-entered')
    .waitFor()

  const code = panel.locator('.hosted-personal-code')
  const input = code.locator('input')
  const copy = code.getByRole('button')
  assert.equal(await input.count(), 0)
  await copy.press('Enter')
  await input.waitFor()
  assert.equal(await input.inputValue(), savedGame.token)
  assert(
    await input.evaluate(
      (field: HTMLInputElement): boolean =>
        document.activeElement === field &&
        field.selectionStart === 0 &&
        field.selectionEnd === field.value.length,
    ),
  )

  await copy.press('Enter')
  await input.waitFor({ state: 'detached' })
  await summary.press('Enter')
  assert.equal(await summary.getAttribute('aria-expanded'), 'false')
}
