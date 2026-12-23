import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const publishedOrigin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8782'
const pageOptions = {
  styles: ['mobile.css', 'h3-theme.css', 'mobile-upgrade.css'],
  modules: ['/web/mobile.mjs'],
  markup: '<script>window.goonkOnlineConfigured=true;</script>',
  publishedOrigin,
}
const failedConnection = {
  mode: 'dialog',
  dialogTitle: 'Connection failed',
  rect: { x: 200, y: 180, w: 400, h: 240 },
}

async function openMenu(context) {
  const page = await context.newPage()
  await page.clock.install()
  const bridge = await openEngineBridge(page, pageOptions)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('New adventure').waitFor()
  assert.equal(await page.getByRole('status').count(), 0)
  return { page, bridge, button }
}

async function checkMenuDetour({ bridge, button }) {
  await button('Multiplayer').tap()
  await button('Back').tap()
  const load = button('Load game')
  await load.waitFor()
  if (await load.isEnabled()) await load.tap()
  await bridge.settle()
  assert.deepEqual(
    bridge.commands().map(([command]) => command),
    [20],
    'A detour through the menu never starts a second launch',
  )
}

async function checkRestart(context) {
  const { page, bridge, button } = await openMenu(context)
  const start = button('New adventure')
  const load = button('Load game')
  await start.tap()
  await page.getByRole('status').waitFor()
  assert.equal(await start.getAttribute('aria-busy'), 'true')
  assert(await load.isDisabled())
  const place = await visibleBox(load, 'The load action stays visible')
  await page.touchscreen.tap(
    place.x + place.width / 2,
    place.y + place.height / 2,
  )
  await bridge.settle()
  assert.deepEqual(
    bridge.commands().map(([command]) => command),
    [20],
  )
  await checkMenuDetour({ bridge, button })
  await bridge.replace({ mode: 'connecting', launchAction: 20 })
  const progress = page.getByRole('status').getByRole('progressbar')
  await progress.waitFor()
  assert.equal(
    await page.getByRole('main').getByRole('button').count(),
    0,
    'The scene tools stay away while the options open',
  )
  await page.clock.fastForward(26000)
  const restart = button('Restart and try again')
  await restart.waitFor()
  assert.equal(await progress.count(), 0)
  await page.route('**/*new-game=1*', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Retry ready' }),
  )
  await restart.tap()
  await page.getByText('Retry ready').waitFor()
  assert.equal(new URL(page.url()).searchParams.get('new-game'), '1')
  assert.deepEqual(bridge.errors, [])
}

async function checkNativeDialog(context) {
  const { page, bridge, button } = await openMenu(context)
  await button('New adventure').tap()
  await page.getByRole('status').waitFor()
  await bridge.replace(failedConnection)
  await page.getByText('Connection failed', { exact: true }).waitFor()
  assert.equal(await button('New adventure').count(), 0)
  assert.equal(await page.getByRole('status').count(), 0)
  assert.deepEqual(bridge.errors, [])
}

await forEachBrowser(async ({ name, browser }) => {
  for (const check of [checkRestart, checkNativeDialog]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      serviceWorkers: 'block',
      storageState: savedLanguage('en', publishedOrigin),
    })
    await check(context)
    await context.close()
  }
  console.log('PASS', name)
})
