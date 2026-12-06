import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const origin = 'http://127.0.0.1:8767'
const dialogSource = fileURLToPath(
  new URL('../vcmi-wasm/lib/html5/dialogs.js', import.meta.url),
)

async function exerciseProgress(page) {
  assert.deepEqual(
    await page.evaluate(() => [
      getFileNameOnly(undefined),
      getFileNameOnly('/home/web_user/Saves/checkpoint.dat'),
      getFileNameOnly('checkpoint.dat'),
    ]),
    ['', 'checkpoint.dat', 'checkpoint.dat'],
  )
  const overlay = page.locator('.fs-sync-overlay')
  const status = overlay.locator('.fs-sync-message')
  const filename = overlay.locator('.fs-sync-file')
  const percentage = overlay.locator('.fs-sync-percent')
  assert.equal(await overlay.isVisible(), false)
  await page.evaluate(() => fsSyncProgress.begin())
  await page.clock.runFor(500)
  assert.equal(await overlay.isVisible(), false)
  await page.evaluate(() => fsSyncProgress.finish())
  await page.clock.runFor(700)
  assert.equal(await overlay.isVisible(), false)

  await page.evaluate(() => fsSyncProgress.begin())
  await page.clock.runFor(500)
  await page.evaluate(() => fsSyncProgress.begin())
  await page.clock.runFor(600)
  assert.equal(await overlay.isVisible(), false)
  await page.clock.runFor(500)
  assert.equal(await overlay.isVisible(), true)
  assert.equal(await status.textContent(), 'Collecting changes')
  assert.equal(await percentage.textContent(), '0%')
  await page.evaluate(() =>
    fsSyncProgress.update(35, 'local', '/home/web_user/Saves/save.dat'),
  )
  assert.equal(await status.textContent(), 'Mounting file system')
  assert.equal(await filename.textContent(), 'save.dat')
  assert.equal(await percentage.textContent(), '35%')
  await page.evaluate(() =>
    fsSyncProgress.update(110, 'remote', 'checkpoint.dat'),
  )
  assert.equal(await status.textContent(), 'Flushing data to disk')
  assert.equal(await filename.textContent(), 'checkpoint.dat')
  assert.equal(await percentage.textContent(), '100%')
  await page.evaluate(() => fsSyncProgress.update('unknown', 'remote', ''))
  assert.equal(await filename.textContent(), ' ')
  assert.equal(await percentage.textContent(), '0%')
  await page.evaluate(() => fsSyncProgress.finish())
  assert.equal(await overlay.isVisible(), false)
  assert.equal(await percentage.textContent(), '100%')
}

for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await silenceTestAudio(page)
    await page.route(origin + '/', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    )
    await page.route(origin + '/dialogs.js', (route) =>
      route.fulfill({
        path: dialogSource,
        contentType: 'text/javascript',
      }),
    )
    await page.clock.install()
    const output =
      browserName === 'chromium' && process.env.STORAGE_PROGRESS_COVERAGE
    if (output) await page.coverage.startJSCoverage()
    await page.goto(origin)
    await page.addScriptTag({ url: '/dialogs.js' })
    await exerciseProgress(page)
    if (output) {
      const coverage = await page.coverage.stopJSCoverage()
      const result = coverage.find(({ url }) => url === origin + '/dialogs.js')
      assert(
        result?.functions.some(({ ranges }) =>
          ranges.some(({ count }) => count > 0),
        ),
      )
      const { source, ...ranges } = result
      const sourceSha256 = createHash('sha256').update(source).digest('hex')
      await writeFile(
        output,
        JSON.stringify({ ...ranges, sourceSha256 }, null, 2),
      )
    }
    console.log(`PASS ${browserName} storage progress, cancellation and reset`)
  } finally {
    await browser.close()
  }
}
