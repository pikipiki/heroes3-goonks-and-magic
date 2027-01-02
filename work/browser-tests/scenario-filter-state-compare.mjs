import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { extname, join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mts'
import { silenceTestAudio } from './silent-audio.mts'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const languages = {
  fr: {
    title: 'Carte d’aventure',
    search: 'Rechercher',
    filters: 'Filtres',
    size: 'Taille',
    reset: 'Réinitialiser',
    any: 'Indifférent',
    both: '2 cartes',
    one: '1 carte',
    empty: '0 cartes',
    noMatch: 'Aucune carte ne correspond à ces filtres.',
    island: 'Île Étoilée',
    desert: 'Grand Désert',
  },
  en: {
    title: 'Adventure map',
    search: 'Search',
    filters: 'Filters',
    size: 'Size',
    reset: 'Reset',
    any: 'Any',
    both: '2 maps',
    one: '1 map',
    empty: '0 maps',
    noMatch: 'No maps match your filters.',
    island: 'Star Island',
    desert: 'Great Desert',
  },
}

function fixture(locale, names) {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/lobby-choices.css"><link rel="stylesheet" href="/web/material-select.css">
    <main id="mobile-app"></main>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createLobbySetup } from '/web/lobby-setup.mjs'
      setLanguage(${JSON.stringify(locale)})
      const state = {
        mode: 'lobby', lobbyReady: true, lobbyHumanCount: 1,
        selectedMap: ${JSON.stringify(names.island)},
        maps: [
          { index: 1, name: ${JSON.stringify(names.island)}, width: 36, height: 36, players: 2, humanSeats: 2, castleChoice: true },
          { index: 2, name: ${JSON.stringify(names.desert)}, width: 144, height: 144, players: 4, humanSeats: 2, castleChoice: false },
        ],
      }
      function send(action) {
        throw new Error('Unexpected game order ' + action)
      }
      const menu = document.getElementById('mobile-app')
      const setup = createLobbySetup({ root: menu.parentElement, menu, send, onChange: receive })
      function receive() {
        if (!setup.observe(state)) setup.update(state)
      }
      receive()
    </script>`
}

const hash = (data) => createHash('sha256').update(data).digest('hex')
const mime = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
}

async function serveFixture(page, source, locale, names) {
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, names),
      })
    }
    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    try {
      return await route.fulfill({
        contentType: mime[extname(url.pathname)],
        path: findBrowserModuleFile(source, url.pathname.slice(1)),
      })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      return route.fulfill({ status: 404 })
    }
  })
}

async function returnToTop(page, search) {
  await search.scrollIntoViewIfNeeded()
  const bounds = await search.boundingBox()
  assert.ok(bounds)
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  )
  await page.mouse.wheel(0, -1800)
  await page.waitForFunction(
    () => document.querySelector('.lobby-picker-content')?.scrollTop === 0,
  )
}

function describeCaptures({ initial, filtered, empty, restored }) {
  return [
    {
      state: 'closed',
      image: initial,
      checks: ['full-catalogue', 'filters-collapsed', 'reset-absent'],
    },
    {
      state: 'filtered',
      image: filtered,
      checks: ['size-selection', 'single-result', 'menu-closed'],
    },
    {
      state: 'empty',
      image: empty,
      checks: ['search-combines-with-size', 'no-match-announced'],
    },
    {
      state: 'restored',
      image: restored,
      checks: [
        'size-and-search-cleared',
        'reset-and-empty-unmounted',
        'focus-restored',
        'no-page-error',
      ],
    },
  ]
}

async function stableCapture(page) {
  let retained
  await expect
    .poll(async () => {
      const image = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      if (retained?.equals(image)) return true
      retained = image
      return false
    })
    .toBe(true)
  return retained
}

async function sample(page, source, locale, names) {
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await serveFixture(page, source, locale, names)
  await page.goto(origin + '/fixture')
  assert.deepEqual(pageErrors, [])
  await page.getByRole('button', { name: new RegExp(names.island) }).click()
  const dialog = page.getByRole('dialog', {
    name: /adventure map|carte d.aventure/i,
  })
  const filters = dialog.getByRole('button', {
    name: new RegExp(`^${names.filters}`),
  })
  const status = dialog.getByRole('status')
  const search = dialog.getByRole('searchbox')
  const size = dialog.getByRole('combobox', { name: names.size })
  const reset = dialog.getByRole('button', {
    name: names.reset,
    includeHidden: true,
  })
  const desert = dialog.getByRole('button', { name: new RegExp(names.desert) })
  const island = dialog.getByRole('button', { name: new RegExp(names.island) })
  const capture = () => stableCapture(page)

  await expect(status).toHaveText(names.both)
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
  await expect(reset).toHaveCount(0)
  const initial = await capture()

  await filters.press('Enter')
  await expect(size).toBeVisible()
  await size.press('ArrowDown')
  const options = page.getByRole('listbox')
  await expect(options).toBeVisible()
  await options.getByRole('option', { name: 'XL', exact: true }).click()
  await expect(options).toHaveCount(0)
  await expect(status).toHaveText(names.one)
  await expect(island).toBeHidden()
  await expect(desert).toBeVisible()
  const filtered = await capture()

  await search.fill('zzzz')
  await expect(status).toHaveText(names.empty)
  await expect(dialog.getByText(names.noMatch)).toBeVisible()
  await expect(desert).toBeHidden()
  const empty = await capture()

  await reset.press('Enter')
  await expect(reset).toHaveCount(0)
  await expect(filters).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(size).toHaveText(names.any)
  await expect(status).toHaveText(names.both)
  await expect(island).toBeVisible()
  await expect(desert).toBeVisible()
  await expect(dialog.getByText(names.noMatch)).toHaveCount(0)
  await returnToTop(page, search)
  await expect(filters).toBeFocused()
  const restored = await capture()
  assert.deepEqual(pageErrors, [])
  return describeCaptures({ initial, filtered, empty, restored })
}

await mkdir(output, { recursive: true })
const evidence = []
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const [locale, terms] of Object.entries(languages)) {
      for (const viewport of viewports) {
        const prefix = `${engineName}-${locale}-${viewport.width}`
        const captures = []
        for (const source of [reference, workspace]) {
          const page = await browser.newPage({
            viewport,
            reducedMotion: 'reduce',
            hasTouch: true,
          })
          try {
            captures.push(await sample(page, source, locale, terms))
          } finally {
            await page.close()
          }
        }
        const [expected, actual] = captures
        for (const [index, result] of actual.entries()) {
          const expectedResult = expected[index]
          assert.equal(result.state, expectedResult.state)
          const sampleKey = prefix + '-' + result.state
          const comparison = compareStorybookPixels(
            expectedResult.image,
            result.image,
          )
          await writeFile(
            join(output, sampleKey + '-expected.png'),
            expectedResult.image,
          )
          await writeFile(join(output, sampleKey + '-actual.png'), result.image)
          evidence.push({
            engineName,
            locale,
            viewport,
            state: result.state,
            checks: result.checks,
            changedPixels: comparison.changedPixels,
            referenceSHA256: hash(expectedResult.image),
            candidateSHA256: hash(result.image),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}
await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
assert.equal(evidence.length, 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
