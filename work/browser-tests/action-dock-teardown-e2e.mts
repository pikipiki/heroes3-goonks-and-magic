import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { launchForCapture } from './stable-capture.mjs'

import type { BrowserType } from 'playwright-core'

const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Action dock contract</title>
<footer id="actions" aria-label="Game actions">
  <button class="primary">Confirm</button>
  <button id="compact">Show actions directly</button>
  <button id="expand">Group extra actions</button>
  <button>Back</button>
</footer>
<script type="module">
import { useActionDock } from '/web/ui/action-dock.mjs'
import { setLanguage } from '/web/i18n.mjs'
setLanguage('en')
const dock = document.getElementById('actions')
const update = (overflow) => {
  useActionDock(dock, { limit: 3, overflow })
  const trigger = dock.querySelector('.ui-overflow-trigger')
  if (trigger) trigger.dataset.testid = 'dock-trigger'
}
document.getElementById('compact').addEventListener('click', () => update(false))
document.getElementById('expand').addEventListener('click', () => update(true))
update(true)
</script></html>`

async function exercise(browserType: BrowserType): Promise<void> {
  const browser = await launchForCapture(browserType)
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    })
    const errors: Error[] = []
    page.on('pageerror', (error) => errors.push(error))
    await page.route('http://dock.test/web/**', (route) => {
      const file = new URL(route.request().url()).pathname.slice(1)
      return route.fulfill({ path: findBrowserModuleFile(process.cwd(), file) })
    })
    await page.route('http://dock.test/dock', (route) =>
      route.fulfill({ contentType: 'text/html', body: html }),
    )
    await page.goto('http://dock.test/dock')
    const trigger = page.getByRole('button', { name: 'More actions' })
    const identity = page.getByTestId('dock-trigger')
    const compact = page.getByRole('menuitem', {
      name: 'Show actions directly',
    })
    const regroup = page.getByRole('button', { name: 'Group extra actions' })
    for (const cycle of [1, 2, 3]) {
      await trigger.press('Enter')
      await compact.press('Enter')
      await identity.waitFor({ state: 'detached' })
      await regroup.waitFor({ state: 'visible' })
      assert.equal(
        await page.getByRole('menu', { includeHidden: true }).count(),
        0,
        `cycle ${cycle}`,
      )
      await regroup.press('Enter')
      await trigger.waitFor({ state: 'visible' })
      assert.equal(await identity.count(), 1, `cycle ${cycle}`)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

for (const browserType of [chromium, webkit]) await exercise(browserType)
