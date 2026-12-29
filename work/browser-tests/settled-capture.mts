import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Page } from '../../tests/quality/node_modules/playwright/test.mjs'

export async function settledCapture(page: Page) {
  let retained: Buffer | undefined
  await expect
    .poll(async () => {
      const bytes = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      if (retained?.equals(bytes)) return true
      retained = bytes
      return false
    })
    .toBe(true)
  return retained
}
