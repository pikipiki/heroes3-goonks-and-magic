import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const CYCLES = 3

const PAGE = `<!doctype html>
<main id="origin"><canvas id="native"></canvas></main>
<section id="target"></section>
<ul></ul>
<script type="module">
  import { createNativeViewport } from '/web/ui/native-viewport.mjs'

  const [native, origin, target, report] = [
    '#native',
    '#origin',
    '#target',
    'ul',
  ].map((selector) => document.querySelector(selector))
  const attach = createNativeViewport(native)
  const note = (text) => {
    const entry = document.createElement('li')
    entry.textContent = text
    report.append(entry)
  }
  const place = () =>
    native.parentNode === target && !origin.contains(native)
      ? 'in the host'
      : native.parentNode === origin && target.childElementCount === 0
        ? 'at its origin'
        : 'lost'

  for (let cycle = 0; cycle < ${CYCLES}; cycle += 1) {
    const restore = attach(target)
    note(place())
    restore()
    note(place())
  }
</script>`

const expected = Array.from({ length: CYCLES }, () => [
  'in the host',
  'at its origin',
]).flat()

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await page.route('**/web/**', (route) => {
      const { pathname } = new URL(route.request().url())
      const file = findBrowserModuleFile(process.cwd(), pathname.slice(1))
      return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort()
    })
    await page.route('**/native-viewport', (route) =>
      route.fulfill({ contentType: 'text/html', body: PAGE }),
    )
    await page.goto('http://localhost/native-viewport')
    const places = page.getByRole('listitem')
    await places.nth(expected.length - 1).waitFor()
    assert.deepEqual(await places.allTextContents(), expected)
    console.log(
      'PASS',
      name,
      'the original canvas moves into each host and returns to its origin',
    )
  } finally {
    await browser.close()
  }
}
