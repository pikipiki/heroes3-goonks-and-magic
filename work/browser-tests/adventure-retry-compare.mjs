import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { chromium, expect, webkit } from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { launchForCapture } from './stable-capture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const scenario = 'The King and Queen'
const lobby = {
  mode: 'lobby', sessionState: 3, lobbyReady: true, lobbyHumanCount: 1,
  selectedMap: scenario, difficulty: 1,
  maps: [{ index: 0, name: scenario, width: 144, height: 144, players: 2, castleChoice: true, path: 'MAPS/known' }],
  players: [], factions: [],
}
const loading = { mode: 'dialog', sessionState: 5 }
const map = { mode: 'map', sessionState: 6, turn: true, day: 1, heroName: 'Christian' }
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const viewports = [
  { width: 320, height: 568 }, { width: 716, height: 279 },
  { width: 820, height: 1180 }, { width: 1180, height: 820 },
]
const focused = process.env.ADVENTURE_RETRY_FOCUS === '1'
const digest = value => createHash('sha256').update(value).digest('hex')

function fixture(locale) {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/game-menu.css">
  <link rel="stylesheet" href="/web/h3-theme.css"><link rel="stylesheet" href="/web/mobile-upgrade.css">
  <link rel="stylesheet" href="/web/mobile-followup.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs'
    sessionStorage.setItem('heroes-goonk.storage-failed','true')
    setLanguage(${JSON.stringify(locale)})
    const publish = detail => window.dispatchEvent(new CustomEvent('goonk-state',{detail}))
    const readState = async (endpoint, options) => {
      const response = await fetch(endpoint, options)
      if (response.ok) publish(await response.json())
    }
    window.Module = {
      _vcmiMobileEnable() {},
      _vcmiMobileCommand(...args) {
        return readState('/native/command', {method:'POST', body:JSON.stringify(args)})
      },
    }
    await import('/web/mobile.mjs')
    publish(${JSON.stringify(lobby)})
    await readState('/native/interrupt')
    await readState('/native/ready')
  </script>`
}

function engine(locale) {
  const commands = []
  const interrupted = Promise.withResolvers()
  const finished = Promise.withResolvers()
  const title = locale === 'fr' ? 'Chargement interrompu' : 'Adventure loading interrupted'
  return {
    commands, title, interrupted, finished,
    async respond(route, pathname) {
      if (pathname === '/native/interrupt') {
        await interrupted.promise
        return route.fulfill({ json: { mode: 'dialog', sessionState: 3, dialogKind: 'error', dialogPresentation: { title, lines: [], choices: [] } } })
      }
      if (pathname === '/native/ready') {
        await finished.promise
        return route.fulfill({ json: map })
      }
      const [action] = route.request().postDataJSON()
      commands.push(action)
      if (action === 22) return route.fulfill({ json: loading })
      if (action === 1) return route.fulfill({ json: lobby })
      return route.fulfill({ status: 204 })
    },
  }
}

async function connect(page, source, locale, boundary) {
  await silenceTestAudio(page)
  await page.route('**/*', route => {
    const { origin: requested, pathname } = new URL(route.request().url())
    if (requested !== origin) return route.abort()
    if (pathname === '/adventure') return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    if (pathname.startsWith('/native/')) return boundary.respond(route, pathname)
    const type = types[extname(pathname)]
    if (!type || !pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    return route.fulfill({ contentType: type, path: resolve(source, '.' + pathname) })
  })
  await page.goto(origin + '/adventure?mobile=1')
}

async function observe(page, source, locale) {
  const boundary = engine(locale)
  const errors = []
  const navigations = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) navigations.push(frame.url()) })
  const capture = () => page.screenshot({ animations: 'disabled', caret: 'hide' })
  try {
    await connect(page, source, locale, boundary)
    const begin = page.getByRole('button', { name: /^(?:Commencer|Start adventure|Start game|Begin)$/ })
    const progress = page.getByRole('progressbar', { name: /Chargement de l’aventure|Loading adventure/ })
    await expect(begin).toBeEnabled()
    await begin.click()
    await expect(progress).toHaveCount(1)
    await expect(progress).toBeVisible()
    assert.deepEqual(boundary.commands.filter(action => action === 22), [22])
    boundary.interrupted.resolve()
    const error = page.getByRole('heading', { name: boundary.title, exact: true })
    await expect(error).toBeVisible()
    await expect(progress).toHaveCount(0)
    const interrupted = await capture()
    await page.getByRole('button', { name: /Valider|Confirm|OK/ }).click()
    await expect(begin).toBeEnabled()
    await expect(progress).toHaveCount(0)
    let retry = await capture()
    if (focused) {
      await expect.poll(async () => {
        const next = await capture()
        const stable = digest(next) === digest(retry)
        retry = next
        return stable
      }).toBe(true)
    }
    await begin.click()
    await expect(progress).toBeVisible()
    await expect(progress).toHaveCount(1)
    const resumed = await capture()
    assert.deepEqual(boundary.commands.filter(action => action === 22 || action === 1), [22, 1, 22])
    boundary.finished.resolve()
    await expect(progress).toHaveCount(0)
    await expect(error).toHaveCount(0)
    const mapSurface = page.getByRole('button', { name: /Fin tour|End turn/ })
    await expect(mapSurface).toBeEnabled()
    const completed = await capture()
    assert.deepEqual(errors, [])
    assert.deepEqual(navigations, [origin + '/adventure?mobile=1'])
    return { interrupted, retry, resumed, completed }
  } finally {
    boundary.interrupted.resolve()
    boundary.finished.resolve()
  }
}

const comparisons = []
for (const driver of focused ? [webkit] : [chromium, webkit]) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of focused ? ['en'] : ['fr', 'en']) for (const viewport of focused ? viewports.slice(0, 1) : viewports) {
      const captures = []
      for (const source of [reference, workspace]) {
        const page = await browser.newPage({ viewport, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' })
        try { captures.push(await observe(page, source, locale)) }
        finally { await page.close() }
      }
      const [expected, actual] = captures
      for (const state of focused ? ['retry'] : Object.keys(expected)) {
        const filename = `${driver.name()}-${locale}-${viewport.width}-${state}`
        await writeFile(join(output, filename + '-expected.png'), expected[state])
        await writeFile(join(output, filename + '-actual.png'), actual[state])
        const { changedPixels } = compareStorybookPixels(expected[state], actual[state])
        comparisons.push({ state, browser: driver.name(), locale, viewport, changedPixels, expectedSha256: digest(expected[state]), actualSha256: digest(actual[state]) })
      }
    }
  } finally { await browser.close() }
}
await writeFile(join(output, 'comparison.json'), JSON.stringify(comparisons, null, 2))
assert.equal(comparisons.length, focused ? 1 : 64)
assert.ok(comparisons.every(row => row.changedPixels === 0))
