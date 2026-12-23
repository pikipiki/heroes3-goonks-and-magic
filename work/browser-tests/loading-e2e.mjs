import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { assertInside } from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const longestInstall = 900_000
const assets = '**/assets/**'
const menuButton = (page) =>
  page.getByRole('button', { name: 'New adventure', exact: true })

async function holdDownloads(page) {
  const { promise, resolve } = Promise.withResolvers()
  await page.route(assets, async (route) => {
    await promise
    await route.continue()
  })
  return async () => {
    resolve()
    await page.unroute(assets, { behavior: 'wait' })
  }
}

async function assertVisible(page, size, parts) {
  await page.setViewportSize(size)
  for (const part of parts) {
    await part.scrollIntoViewIfNeeded()
    const screen = { x: 0, y: 0, ...size }
    assertInside(await part.boundingBox(), screen, 'The progress is visible')
  }
}

async function checkInstallation(page) {
  const progress = page.getByRole('region', { name: 'Loading game' })
  const rows = progress.getByRole('listitem')
  await rows.nth(7).waitFor()
  assert.equal(await rows.count(), 8, 'Eight files download together')
  for (const row of await rows.allInnerTexts())
    assert.match(row, /\S+\s+\d+ % · .+ \/ .+ · .+\/s/u)
  const parts = [
    progress.getByRole('heading', { name: 'Downloading game' }),
    progress.getByRole('progressbar', { name: 'Overall progress' }),
    progress.getByText(/\/s · .+ files remaining out of .+ · 8 in progress/u),
  ]
  await assertVisible(page, portrait, parts)
  await assertVisible(page, landscape, parts)
}

async function checkTemporaryMode(page) {
  const name = 'Loading game data in temporary mode…'
  const parts = [
    page.getByText('Step 2 of 2', { exact: true }),
    page.getByRole('progressbar', { name }),
    page.getByText(/% · .+ downloaded$/u),
  ]
  for (const part of parts) await part.waitFor()
  await assertVisible(page, portrait, parts)
  await assertVisible(page, landscape, parts)
}

async function checkSecondLaunch(page) {
  const downloads = []
  page.on('request', (request) => {
    if (request.resourceType() === 'image') return
    if (request.url().includes('/assets/')) downloads.push(request.url())
  })
  await page.reload()
  await menuButton(page).waitFor()
  assert.deepEqual(downloads, [], 'The second launch downloads nothing')
}

async function checkLoading(engine, { installs }) {
  const browser = await engine.launch()
  const context = await browser.newContext({
    viewport: portrait,
    hasTouch: true,
    bypassCSP: true,
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(longestInstall)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    await silenceTestAudio(page)
    const release = await holdDownloads(page)
    await page.goto(`${origin}/game.html?mobile=1`)
    await (installs ? checkInstallation(page) : checkTemporaryMode(page))
    await release()
    await menuButton(page).waitFor()
    if (installs) await checkSecondLaunch(page)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

await checkLoading(chromium, { installs: true })
console.log('PASS chromium installation, menu, second launch without download')
await checkLoading(webkit, { installs: false })
console.log('PASS webkit temporary mode without storage, menu')
