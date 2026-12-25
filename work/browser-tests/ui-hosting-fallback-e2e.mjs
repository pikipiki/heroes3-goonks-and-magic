import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { expectClass, forEachBrowser } from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const types = { '.mjs': 'text/javascript', '.css': 'text/css' }

function serveHosting(route) {
  const { pathname } = new URL(route.request().url())
  if (pathname === '/landing')
    return route.fulfill({
      body: readFileSync('web/hosting-index.html'),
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
      : pathname.slice(1)
  if (!file.startsWith('web/')) return route.abort()

  const stored = findBrowserModuleFile(process.cwd(), file)
  if (!existsSync(stored)) return route.abort()

  return route.fulfill({
    path: stored,
    contentType: types[path.extname(file)],
  })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const secure of [true, false]) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 568 },
    })
    const requests = []
    const errors = []
    await silenceTestAudio(page)
    page.on('request', (request) =>
      requests.push(new URL(request.url()).pathname),
    )
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript((isSecure) => {
      Object.defineProperty(window, 'isSecureContext', { value: isSecure })
      Object.defineProperty(window, 'crossOriginIsolated', { value: true })
    }, secure)
    await page.route('http://localhost/**', serveHosting)
    await page.goto('http://localhost/landing')
    if (secure) {
      await page.waitForURL('**/game.html')
      assert(
        !requests.some((pathname) => pathname.endsWith('mui-runtime.mjs')),
        'Successful isolation handoff must not wait for React/MUI',
      )
    } else {
      const retry = page.getByRole('button')
      await retry.waitFor()
      await expectClass(
        retry,
        'MuiButton-root',
        'The retry is a real MUI button',
      )
      assert.equal(await retry.getAttribute('type'), 'button')
      await page.getByText(/HTTPS/).first().waitFor()
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log(
    'PASS',
    name,
    'instant isolation handoff; lazy real MUI retry only on error',
  )
})
