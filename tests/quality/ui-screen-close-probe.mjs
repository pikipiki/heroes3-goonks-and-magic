import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium, webkit } from 'playwright'
import { expect } from 'playwright/test'

const origin = 'http://screen-boundary.test'
const fixture = await readFile(new URL('./ui-screen-close-probe.html', import.meta.url))
const moduleRoot = path.resolve('web')
const reports = []
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 430, height: 932 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route(origin + '/**', async (route) => {
      const requested = new URL(route.request().url()).pathname
      if (requested === '/') {
        await route.fulfill({ contentType: 'text/html', body: fixture })
        return
      }
      const filename = path.resolve(moduleRoot, '.' + requested.slice(4))
      if (!requested.startsWith('/web/') || !filename.startsWith(moduleRoot + path.sep)) {
        await route.abort()
        return
      }
      await route.fulfill({ path: filename })
    })
    await page.goto(origin)
    const open = page.getByRole('button', { name: 'Open native panel' })
    const panel = page.getByRole('dialog', { name: 'Native panel' })
    const close = panel.getByRole('button', { name: 'Close', exact: true })
    const byName = (name) => panel.getByRole('button', { name, exact: true })
    const result = page.getByRole('status', { name: 'Native acknowledgements' })
    const openerFocusAfterRemoval = []
    const observeFocus = async () => {
      try {
        await expect(open).toBeFocused({ timeout: 500 })
        openerFocusAfterRemoval.push(true)
      } catch {
        openerFocusAfterRemoval.push(false)
      }
    }

    await open.focus()
    await open.click()
    await expect(close).toHaveCount(1)
    await expect(byName('Back')).toHaveCount(0)
    await byName('Block exit').click()
    await expect(close).toBeDisabled()
    await page.keyboard.press('Escape')
    await expect(panel).toBeVisible()
    await expect(panel.getByRole('status')).toHaveText('No command acknowledged')
    await byName('Allow exit').click()
    await expect(close).toBeEnabled()
    await close.click()
    await expect(panel).toHaveCount(0)
    await expect(result).toHaveText('Original exit 1')
    await observeFocus()

    await open.focus()
    await open.click()
    await expect(close).toBeVisible()
    await byName('Replace exit').click()
    await expect(close).toBeEnabled()
    await page.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
    await expect(result).toHaveText('Replacement exit 2')
    await observeFocus()

    await open.focus()
    await open.click()
    await expect(close).toBeVisible()
    await close.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toHaveCount(0)
    await expect(result).toHaveText('Original exit 3')
    await observeFocus()
    expect(errors).toEqual([])
    reports.push({ engineName, accessibleClose: 1, hiddenBack: true, disabledPropagates: true, acknowledgements: 3, replacementUsedByEscape: true, openerFocusAfterRemoval })
  } finally {
    await browser.close()
  }
}
process.stdout.write(JSON.stringify(reports, null, 2) + '\n')
