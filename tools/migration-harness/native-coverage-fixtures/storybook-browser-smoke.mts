import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'

import type { BrowserType } from 'playwright'
for (const [name, launcher] of [
  ['chromium', chromium],
  ['webkit', webkit],
] satisfies [string, BrowserType][]) {
  const browser = await launcher.launch({ headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 640, height: 480 },
    })
    await page.setContent(
      '<button type="button" onclick="this.insertAdjacentHTML(\'afterend\',\'<output role=status>Ready</output>\')">Open</button>',
    )
    await page.getByRole('button', { name: 'Open' }).click()
    const status = page.getByRole('status')
    await status.waitFor({ state: 'visible' })
    assert.equal(await status.textContent(), 'Ready')
    console.log('GENERIC_BROWSER_SMOKE', name, 'success')
  } finally {
    await browser.close()
  }
}
