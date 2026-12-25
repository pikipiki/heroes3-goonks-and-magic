import assert from 'node:assert/strict'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { silenceTestAudio } from '../../work/browser-tests/silent-audio.mjs'
import { visualExitCode } from './visual-changes.mjs'
import { compareStorybookPixels } from './storybook-pixels.mjs'
import { verifySavedGameCode } from './hosted-library-code-interactions.mjs'
import { launchForCapture } from '../../work/browser-tests/stable-capture.mjs'

const repository = fileURLToPath(new URL('../..', import.meta.url))
const requireGameDependencies = createRequire(join(repository, 'package.json'))
const { chromium, webkit } = requireGameDependencies('playwright-core')
const origin = 'http://localhost'
const matchId = '11111111-2222-3333-4444-555555555555'
const savedGame = {
  endpoint: `${origin}/relay`,
  matchId,
  token: 'ABCD1234EFGH',
  name: 'Dragon Pass',
}
const currentPresence = { matchId, players: 2, connectedPlayers: 1 }
const mobileViewports = [
  [320, 568],
  [360, 640],
  [430, 932],
  [568, 280],
  [716, 279],
  [844, 390],
  [820, 1180],
  [1180, 820],
]
const desktopViewports = [
  [1024, 768],
  [1366, 768],
]
const viewports = [
  ...mobileViewports.map(([width, height]) => ({
    width,
    height,
    mobile: true,
  })),
  ...desktopViewports.map(([width, height]) => ({
    width,
    height,
    mobile: false,
  })),
]
const styles = ['mobile', 'h3-theme', 'game-menu', 'mobile-upgrade']
const mimeTypes = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
}

function fixturePage(mobile) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    ${styles.map((style) => `<link rel="stylesheet" href="/web/${style}.css">`).join('')}
    <canvas id="canvas" width="800" height="600"></canvas>
    <script>
      window.Module = {_vcmiMobileEnable(){}, _vcmiMobileCommand(){}};
      window.goonkHostedAlerts = {endpoint: '/relay', poolEndpoint: '${savedGame.endpoint}', publicKey: 'AA'};
    </script>
    ${mobile ? '<script type="module" src="/web/mobile.mjs"></script>' : ''}
    <script type="module" src="/web/game-menu.mjs"></script>`
}

async function serveFixture(page, source, mobile) {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture')
      return route.fulfill({
        contentType: 'text/html',
        body: fixturePage(mobile),
      })
    if (url.pathname === '/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}), opfsUnlink=async()=>{}, opfsFlush=async()=>{};',
      })
    if (url.pathname === '/relay') {
      assert.equal(
        route.request().headers().authorization,
        `Bearer ${savedGame.token}`,
      )
      if (url.searchParams.get('alerts') === '1') {
        return route.fulfill({ json: { matchId, alertsEnabled: false } })
      }
      assert.equal(url.searchParams.get('preview'), '1')
      return route.fulfill({ json: currentPresence })
    }
    if (!url.pathname.startsWith('/web/')) return route.abort()
    const path = findBrowserModuleFile(source, url.pathname.slice(1))
    try {
      return await route.fulfill({
        path,
        contentType: mimeTypes[extname(path)],
      })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      return route.fulfill({ status: 404 })
    }
  })
}

async function openSavedGames(page, language, mobile, populated) {
  await page.addInitScript((locale) => {
    localStorage.setItem('heroes-goonk.language', locale)
  }, language)
  await page.goto(`${origin}/fixture?mobile=${mobile ? '1' : '0'}`, {
    waitUntil: 'commit',
  })
  const launcher = page.locator('#game-menu-toggle')
  await launcher.waitFor()
  await page.evaluate(
    ({ games }) => {
      localStorage.setItem('heroes-goonk.hosted-seat', JSON.stringify(games))
      window.dispatchEvent(
        new CustomEvent('goonk-state', { detail: { mode: 'menu' } }),
      )
    },
    { games: populated ? [savedGame] : [] },
  )
  const menu = page.locator('#game-menu')
  if (mobile) {
    await page.locator('[data-open-multiplayer]').press('Enter')
    await page.locator('[data-open-hosted-match]').press('Enter')
  } else {
    await launcher.click()
    await menu.locator('[data-menu=hosted-match]').click()
  }
  const gamesButton = menu.getByRole('button', {
    name: language === 'fr' ? /^Mes parties/ : /^My games/,
  })
  await gamesButton.press('Enter')
  return menu
}

async function capture(browser, source, viewport, language, populated) {
  const { mobile, ...dimensions } = viewport
  const page = await browser.newPage({
    viewport: dimensions,
    hasTouch: mobile,
    reducedMotion: 'reduce',
  })
  const failures = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.setDefaultTimeout(7500)
  try {
    await silenceTestAudio(page)
    await serveFixture(page, source, mobile)
    const menu = await openSavedGames(page, language, mobile, populated)
    const library = menu.locator('.hosted-game-library')
    const empty = library.locator('[data-library-empty]')
    if (populated) {
      const saved = library.locator(`[data-saved-id="${matchId}"]`)
      await saved
        .getByText(
          language === 'fr' ? '1/2 joueurs connectés' : '1/2 players connected',
          { exact: true },
        )
        .waitFor()
      assert.equal(await empty.count(), 0)
    } else {
      await empty.waitFor()
      assert.equal(
        await empty.textContent(),
        language === 'fr'
          ? 'Aucune partie mémorisée sur cet appareil.'
          : 'No games saved on this device.',
      )
      assert.match(await empty.getAttribute('class'), /MuiTypography-body2/)
    }
    const heading = library.locator('h3')
    assert(await heading.evaluate((node) => document.activeElement === node))
    await page.mouse.move(0, 0)
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise((complete) =>
        requestAnimationFrame(() => requestAnimationFrame(complete)),
      )
    })
    const image = await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
    })
    if (
      source === repository &&
      populated &&
      [320, 844, 820, 1180, 1366].includes(dimensions.width)
    ) {
      await verifySavedGameCode(page, menu, savedGame, mobile)
    }
    const close = menu.locator('[data-menu=close]:visible')
    await close.press('Enter')
    await library.waitFor({ state: 'detached' })
    assert.deepEqual(failures, [])
    return image
  } catch (error) {
    throw new Error(
      `Hosted library capture failed (${language}, ${dimensions.width}×${dimensions.height}, ${populated ? 'saved' : 'empty'}). ${failures.join('\n')}`,
      { cause: error },
    )
  } finally {
    await page.close()
  }
}

async function compareCase(browser, sources, directory, scenario) {
  const { browserName, language, viewport, populated } = scenario
  const name = [
    browserName,
    language,
    `${viewport.width}x${viewport.height}`,
    populated ? 'saved' : 'empty',
  ].join('-')
  const expected = await capture(
    browser,
    sources.reference,
    viewport,
    language,
    populated,
  )
  const actual = await capture(
    browser,
    sources.current,
    viewport,
    language,
    populated,
  )
  const { changedPixels, diff } = compareStorybookPixels(expected, actual)
  await writeFile(join(directory, `${name}-expected.png`), expected)
  await writeFile(join(directory, `${name}-actual.png`), actual)
  const diffFile = join(directory, `${name}-diff.png`)
  if (changedPixels) await writeFile(diffFile, PNG.sync.write(diff))
  else await rm(diffFile, { force: true })
  return { name, changedPixels }
}

const [referenceRoot, outputRoot] = process.argv.slice(2)
if (!referenceRoot || !outputRoot)
  throw new Error(
    'Usage: compare-hosted-library.mjs <reference checkout> <output>',
  )
const sources = { reference: resolve(referenceRoot), current: repository }
const directory = resolve(outputRoot)
await mkdir(directory, { recursive: true })
const comparisons = []
for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  for (const language of ['fr', 'en']) {
    for (const viewport of viewports) {
      const browser = await launchForCapture(engine)
      try {
        for (const populated of [false, true]) {
          comparisons.push(
            await compareCase(browser, sources, directory, {
              browserName,
              language,
              viewport,
              populated,
            }),
          )
        }
      } finally {
        await browser.close()
      }
    }
  }
}
const differences = comparisons.filter((result) => result.changedPixels)
await writeFile(
  join(directory, 'comparison.json'),
  JSON.stringify({ comparisons, differences }, null, 2) + '\n',
)
console.log(
  `${comparisons.length} hosted library comparisons, ${differences.length} differences.`,
)
if (differences.length) {
  console.error(differences)
  process.exitCode = visualExitCode('hosted-library', differences.length)
}
