import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const fixture = await readFile(
  new URL('./sprite-outline-fixture.html', import.meta.url),
)
const spritePath = 'mod/goonk/Content/Sprites2x/goonk/structure-tavern.png'
const files = [
  ['/image-outline.mjs', 'web/image-outline.mjs', 'text/javascript'],
  ['/tavern.png', spritePath, 'image/png'],
]
const labels = ['Full tavern sprite outline', 'Cropped tavern sprite outline']
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function capture(browser, directory) {
  const page = await browser.newPage({ viewport: { width: 568, height: 320 } })
  const errors = []
  const observations = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    await page.route('http://127.0.0.1/**', async (route) => {
      const { pathname } = new URL(route.request().url())
      if (pathname === '/fixture')
        return route.fulfill({ contentType: 'text/html', body: fixture })
      if (pathname === '/measurements') {
        observations.push(route.request().postDataJSON())
        return route.fulfill({ status: 204 })
      }
      const file = files.find(([name]) => name === pathname)
      if (!file) return route.abort()
      const [, path, contentType] = file
      return route.fulfill({
        contentType,
        path: findBrowserModuleFile(directory, path),
      })
    })
    await page.goto('http://127.0.0.1/fixture')
    await expect(page.getByRole('status')).toHaveText(
      'Measured both sprite outlines',
    )
    assert.equal(observations.length, 1)
    assert.equal(observations[0].length, labels.length)
    const screenshots = []
    for (const [index, label] of labels.entries()) {
      const result = observations[0][index]
      assert(
        result.opaque > 0 && result.outline > 0 && result.red > 0,
        JSON.stringify(result),
      )
      assert.equal(result.outside, 0, JSON.stringify(result))
      assert.equal(result.changedOpaque, 0, JSON.stringify(result))
      const canvas = page.getByRole('img', { name: label, exact: true })
      await expect(canvas).toBeVisible()
      screenshots.push({
        label,
        result,
        image: await canvas.screenshot({ animations: 'disabled' }),
      })
    }
    assert.deepEqual(errors, [])
    return screenshots
  } finally {
    await page.close()
  }
}

const cases = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await driver.launch()
  try {
    const expected = await capture(browser, reference)
    const actual = await capture(browser, workspace)
    for (const [index, item] of actual.entries()) {
      const title = index === 0 ? 'full' : 'cropped'
      assert.deepEqual(item.result, expected[index].result)
      assert(
        item.image.equals(expected[index].image),
        'Visual difference for ' + engine + ' ' + title,
      )
      for (const [kind, shot] of [
        ['expected', expected[index]],
        ['actual', item],
      ]) {
        await writeFile(
          resolve(output, engine + '-' + title + '-' + kind + '.png'),
          shot.image,
        )
      }
      cases.push({
        engine,
        title,
        counts: item.result,
        sha256: hash(item.image),
      })
    }
  } finally {
    await browser.close()
  }
}
assert.equal(cases.length, 4)
await writeFile(
  resolve(output, 'comparison.json'),
  JSON.stringify(cases, null, 2) + '\n',
)
