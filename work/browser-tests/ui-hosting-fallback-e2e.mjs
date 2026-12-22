import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { inEachBrowser } from './page-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const contentTypes = { '.mjs': 'text/javascript', '.css': 'text/css' }

function answer(route) {
  const { pathname } = new URL(route.request().url())
  if (pathname === '/landing')
    return route.fulfill({
      path: path.resolve('web/hosting-index.html'),
      contentType: 'text/html',
    })
  if (pathname === '/game.html')
    return route.fulfill({
      body: '<!doctype html><title>Game ready</title><p>Game ready</p>',
      contentType: 'text/html',
    })
  const file =
    pathname === '/hosting-bootstrap.mjs'
      ? 'web/hosting-bootstrap.mjs'
      : `.${pathname}`
  const served = file.startsWith('web/') || file.startsWith('./web/')
  if (!served || !existsSync(file)) return route.abort()
  return route.fulfill({
    path: path.resolve(file),
    contentType: contentTypes[path.extname(file)],
  })
}

async function openLanding(browser, secure) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } })
  const requests = []
  const errors = []
  page.on('request', (request) => requests.push(request.url()))
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.addInitScript((value) => {
    Object.defineProperty(window, 'isSecureContext', { value })
    Object.defineProperty(window, 'crossOriginIsolated', { value: true })
  }, secure)
  await page.route('http://localhost/**', answer)
  await page.goto('http://localhost/landing')
  return { page, requests, errors }
}

await inEachBrowser(async ({ name, browser }) => {
  const isolated = await openLanding(browser, true)
  await isolated.page.waitForURL('**/game.html')
  assert(
    !isolated.requests.some((url) => url.endsWith('mui-runtime.mjs')),
    'Successful isolation handoff must not wait for React/MUI',
  )
  assert.deepEqual(isolated.errors, [])
  const refused = await openLanding(browser, false)
  const retry = refused.page.getByRole('button')
  await retry.waitFor()
  assert.match(await retry.getAttribute('class'), /\bMuiButton-root\b/)
  assert.equal(await retry.getAttribute('type'), 'button')
  await refused.page.getByText(/HTTPS/).first().waitFor()
  assert.deepEqual(refused.errors, [])
  console.log(
    'PASS',
    name,
    'instant isolation handoff; lazy real MUI retry only on error',
  )
})
