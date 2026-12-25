import assert from 'node:assert/strict'
import { expectClass, forEachBrowser } from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const site = new URL(process.env.GOONK_TEST_ORIGIN)
const entry = new URL('/index.html', site)
const game = new URL('/game.html', site)
const scenarios = [
  { secure: true },
  {
    secure: false,
    status: 'Ouvre ce site en HTTPS pour lancer le jeu.',
    retry: 'Réessayer',
  },
  {
    secure: false,
    locale: 'en',
    status: 'Open this site over HTTPS to start the game.',
    retry: 'Try again',
  },
]

function serveGameHandoff(route) {
  return route.fulfill({
    body: '<!doctype html><title>Game ready</title><p>Game ready</p>',
    contentType: 'text/html',
  })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const scenario of scenarios) {
    const localStorage = scenario.locale
      ? [{ name: 'heroes-goonk.language', value: scenario.locale }]
      : []
    const page = await browser.newPage({
      storageState: {
        cookies: [],
        origins: [{ origin: site.origin, localStorage }],
      },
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
    }, scenario.secure)
    await page.route(game.href, serveGameHandoff)
    await page.goto(entry.href)
    if (scenario.secure) {
      await page.waitForURL(game.href)
      assert(
        !requests.some((pathname) => pathname.endsWith('mui-runtime.mjs')),
        'Successful isolation handoff must not wait for React/MUI',
      )
    } else {
      const retry = page.getByRole('button', { name: scenario.retry })
      await retry.waitFor()
      await expectClass(
        retry,
        'MuiButton-root',
        'The retry is a real MUI button',
      )
      assert.equal(await retry.getAttribute('type'), 'button')
      await page.getByText(scenario.status, { exact: true }).waitFor()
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
